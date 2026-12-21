//! Wykrywanie serwera Axis w sieci lokalnej: UDP broadcast + mDNS.
//! Desktop: odpowiada na sondy i rozgłasza beacon + rejestruje usługę mDNS.
//! Mobile/desktop: komenda `discover` zbiera serwery.
use crate::netinfo;
use serde::{Deserialize, Serialize};
use serde_json::json;
use std::{collections::HashMap, net::SocketAddr, time::Duration};
use tokio::net::UdpSocket;

pub const PROBE_PORT: u16 = 47800;
pub const BEACON_PORT: u16 = 47801;
pub const PROBE: &str = "AXIS_DISCOVER";

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Found {
    pub id: String,
    pub name: String,
    pub ip: String,
    pub port: u16,
}

pub fn announce_json(id: &str, name: &str, port: u16, ip: &str) -> String {
    json!({"axis": 1, "id": id, "name": name, "port": port, "ip": ip}).to_string()
}

fn parse(buf: &[u8], from: SocketAddr) -> Option<Found> {
    let v: serde_json::Value = serde_json::from_slice(buf).ok()?;
    if v.get("axis")?.as_i64()? != 1 {
        return None;
    }
    let ip = v.get("ip").and_then(|x| x.as_str()).filter(|s| !s.is_empty()).map(|s| s.to_string()).unwrap_or_else(|| from.ip().to_string());
    Some(Found {
        id: v.get("id")?.as_str()?.to_string(),
        name: v.get("name")?.as_str()?.to_string(),
        ip,
        port: v.get("port")?.as_u64()? as u16,
    })
}

/// ----- strona serwera (desktop) -----
#[cfg(desktop)]
pub fn spawn_responder(sh: std::sync::Arc<crate::state::Shared>) {
    // odpowiadacz sond
    let sh1 = sh.clone();
    tauri::async_runtime::spawn(async move {
        let sock = match UdpSocket::bind(("0.0.0.0", PROBE_PORT)).await {
            Ok(s) => s,
            Err(_) => return,
        };
        let _ = sock.set_broadcast(true);
        let mut buf = [0u8; 256];
        loop {
            if let Ok((n, from)) = sock.recv_from(&mut buf).await {
                if &buf[..n] == PROBE.as_bytes() {
                    let (id, port, iface) = {
                        let s = sh1.settings.lock().unwrap();
                        (s.server_id.clone(), s.port, s.iface.clone())
                    };
                    let name = hostname::get().map(|h| h.to_string_lossy().to_string()).unwrap_or_else(|_| "Axis PC".into());
                    let msg = announce_json(&id, &name, port, &netinfo::preferred_ip(&iface));
                    let _ = sock.send_to(msg.as_bytes(), from).await;
                }
            }
        }
    });
    // beacon co 2 s (telefony zapamiętane łączą się same, gdy tylko serwer jest dostępny)
    let sh2 = sh.clone();
    tauri::async_runtime::spawn(async move {
        let sock = match UdpSocket::bind(("0.0.0.0", 0)).await {
            Ok(s) => s,
            Err(_) => return,
        };
        let _ = sock.set_broadcast(true);
        loop {
            let (id, port, iface) = {
                let s = sh2.settings.lock().unwrap();
                (s.server_id.clone(), s.port, s.iface.clone())
            };
            let name = hostname::get().map(|h| h.to_string_lossy().to_string()).unwrap_or_else(|_| "Axis PC".into());
            for i in netinfo::interfaces() {
                if !iface.is_empty() && i.ip != iface {
                    continue;
                }
                let msg = announce_json(&id, &name, port, &i.ip);
                let _ = sock.send_to(msg.as_bytes(), format!("{}:{}", i.broadcast, BEACON_PORT)).await;
            }
            tokio::time::sleep(Duration::from_secs(2)).await;
        }
    });
    // mDNS (rejestracja odświeżana, gdy zmieni się port)
    std::thread::spawn(move || {
        use mdns_sd::{ServiceDaemon, ServiceInfo};
        let daemon = match ServiceDaemon::new() {
            Ok(d) => d,
            Err(_) => return,
        };
        let host = hostname::get().map(|h| h.to_string_lossy().to_string()).unwrap_or_else(|_| "axis-pc".into());
        let mut current: u16 = 0;
        loop {
            let (id, port) = {
                let s = sh.settings.lock().unwrap();
                (s.server_id.clone(), s.port)
            };
            if port != current {
                let props = [("id", id.as_str())];
                if let Ok(info) = ServiceInfo::new("_axis._tcp.local.", &host, &format!("{}.local.", host), "", port, &props[..]) {
                    let _ = daemon.register(info.enable_addr_auto());
                    current = port;
                }
            }
            std::thread::sleep(Duration::from_secs(5));
        }
    });
}

/// ----- strona klienta -----
pub async fn discover(timeout_ms: u64) -> Vec<Found> {
    let mut found: HashMap<String, Found> = HashMap::new();
    let timeout = Duration::from_millis(timeout_ms.clamp(500, 8000));

    // mDNS w osobnym wątku
    let (mtx, mrx) = std::sync::mpsc::channel::<Found>();
    let t_ms = timeout;
    std::thread::spawn(move || {
        use mdns_sd::{ServiceDaemon, ServiceEvent};
        if let Ok(d) = ServiceDaemon::new() {
            if let Ok(rx) = d.browse("_axis._tcp.local.") {
                let end = std::time::Instant::now() + t_ms;
                while std::time::Instant::now() < end {
                    if let Ok(ServiceEvent::ServiceResolved(info)) = rx.recv_timeout(Duration::from_millis(200)) {
                        let ip = info.get_addresses().iter().find(|a| a.is_ipv4()).map(|a| a.to_string());
                        if let Some(ip) = ip {
                            let id = info.get_property_val_str("id").unwrap_or("").to_string();
                            let _ = mtx.send(Found {
                                id: if id.is_empty() { format!("mdns-{}", ip) } else { id },
                                name: info.get_hostname().trim_end_matches(".local.").to_string(),
                                ip,
                                port: info.get_port(),
                            });
                        }
                    }
                }
            }
            let _ = d.shutdown();
        }
    });

    // UDP: sonda + nasłuch beaconów
    if let Ok(sock) = UdpSocket::bind(("0.0.0.0", 0)).await {
        let _ = sock.set_broadcast(true);
        let beacon = UdpSocket::bind(("0.0.0.0", BEACON_PORT)).await.ok();
        let mut targets = vec![format!("255.255.255.255:{}", PROBE_PORT)];
        for i in netinfo::interfaces() {
            targets.push(format!("{}:{}", i.broadcast, PROBE_PORT));
        }
        for t in &targets {
            let _ = sock.send_to(PROBE.as_bytes(), t).await;
        }
        let end = tokio::time::Instant::now() + timeout;
        let mut b1 = [0u8; 512];
        let mut b2 = [0u8; 512];
        let mut resend = 0;
        loop {
            let left = end.saturating_duration_since(tokio::time::Instant::now());
            if left.is_zero() {
                break;
            }
            tokio::select! {
                r = sock.recv_from(&mut b1) => { if let Ok((n, from)) = r { if let Some(f) = parse(&b1[..n], from) { found.insert(f.id.clone(), f); } } }
                r = async { match &beacon { Some(b) => b.recv_from(&mut b2).await, None => std::future::pending().await } } => {
                    if let Ok((n, from)) = r { if let Some(f) = parse(&b2[..n], from) { found.insert(f.id.clone(), f); } }
                }
                _ = tokio::time::sleep(Duration::from_millis(700)) => {
                    if resend < 3 { resend += 1; for t in &targets { let _ = sock.send_to(PROBE.as_bytes(), t).await; } }
                }
                _ = tokio::time::sleep(left) => break,
            }
        }
    }
    while let Ok(f) = mrx.try_recv() {
        found.entry(f.id.clone()).or_insert(f);
    }
    found.into_values().collect()
}
