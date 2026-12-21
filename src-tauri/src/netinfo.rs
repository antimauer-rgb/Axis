//! Interfejsy sieciowe i pomocnicze adresy.
use serde::Serialize;
use std::net::Ipv4Addr;

#[derive(Serialize, Clone, Debug)]
pub struct Iface {
    pub name: String,
    pub ip: String,
    pub broadcast: String,
    pub kind: String, // wifi | ethernet | other
}

fn kind_of(name: &str) -> &'static str {
    let n = name.to_lowercase();
    if n.contains("wi-fi") || n.contains("wifi") || n.contains("wlan") || n.contains("wireless") || n.starts_with("wl") {
        "wifi"
    } else if n.contains("ethernet") || n.starts_with("eth") || n.starts_with("enp") || n.starts_with("eno") || n.starts_with("en") {
        "ethernet"
    } else {
        "other"
    }
}

pub fn interfaces() -> Vec<Iface> {
    let mut out = Vec::new();
    if let Ok(list) = if_addrs::get_if_addrs() {
        for i in list {
            if i.is_loopback() {
                continue;
            }
            if let if_addrs::IfAddr::V4(v4) = &i.addr {
                if v4.ip.is_link_local() {
                    continue;
                }
                let bc = v4
                    .broadcast
                    .unwrap_or_else(|| {
                        let ip = u32::from(v4.ip);
                        let mask = u32::from(v4.netmask);
                        Ipv4Addr::from(ip | !mask)
                    });
                out.push(Iface {
                    name: i.name.clone(),
                    ip: v4.ip.to_string(),
                    broadcast: bc.to_string(),
                    kind: kind_of(&i.name).into(),
                });
            }
        }
    }
    out
}

/// Adres używany do wyświetlania / ogłaszania serwera.
pub fn preferred_ip(selected: &str) -> String {
    let list = interfaces();
    if !selected.is_empty() && list.iter().any(|i| i.ip == selected) {
        return selected.to_string();
    }
    list.iter()
        .find(|i| i.kind == "wifi")
        .or_else(|| list.iter().find(|i| i.kind == "ethernet"))
        .or_else(|| list.first())
        .map(|i| i.ip.clone())
        .unwrap_or_else(|| "127.0.0.1".into())
}

/// Publiczny IP (dla trybu zdalnego) – proste żądanie HTTP/1.0 bez dodatkowych zależności TLS.
pub async fn public_ip() -> Result<String, String> {
    use tokio::io::{AsyncReadExt, AsyncWriteExt};
    let mut s = tokio::time::timeout(
        std::time::Duration::from_secs(5),
        tokio::net::TcpStream::connect("api.ipify.org:80"),
    )
    .await
    .map_err(|_| "timeout".to_string())?
    .map_err(|e| e.to_string())?;
    s.write_all(b"GET / HTTP/1.0\r\nHost: api.ipify.org\r\nConnection: close\r\n\r\n")
        .await
        .map_err(|e| e.to_string())?;
    let mut buf = String::new();
    s.read_to_string(&mut buf).await.map_err(|e| e.to_string())?;
    buf.rsplit("\r\n\r\n").next().map(|v| v.trim().to_string()).filter(|v| !v.is_empty()).ok_or_else(|| "brak odpowiedzi".into())
}
