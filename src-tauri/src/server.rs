//! Serwer WebSocket Axis: autoryzacja PIN/token, heartbeat, sterowanie, synchronizacja motywów.
use crate::{desktop, input::Cmd, netinfo, state::*};
use futures_util::{SinkExt, StreamExt};
use serde_json::{json, Value};
use std::sync::{mpsc::Sender, Arc};
use std::time::Duration;
use tauri::{AppHandle, Emitter};
use tokio::{net::TcpListener, sync::mpsc, time::timeout};
use tokio_tungstenite::{accept_async, tungstenite::Message};

pub const THEMES: [&str; 6] = ["ironman", "spiderman", "scarletwitch", "segesta", "cyberneon", "quantumfrost"];

pub fn emit_state(app: &AppHandle, sh: &Shared) {
    let _ = app.emit("state", sh.snapshot());
}

/// (Re)start nasłuchu – zabija poprzedni listener i otwiera nowy z aktualnych ustawień.
pub fn restart(app: AppHandle, sh: Arc<Shared>, input: Sender<Cmd>) {
    let _ = sh.kill.send(());
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(Duration::from_millis(200)).await;
        run(app, sh, input).await;
    });
}

async fn run(app: AppHandle, sh: Arc<Shared>, input: Sender<Cmd>) {
    let (port, mode, iface) = {
        let s = sh.settings.lock().unwrap();
        (s.port, s.mode.clone(), s.iface.clone())
    };
    let host = if mode == "lan" && !iface.is_empty() { iface } else { "0.0.0.0".to_string() };
    let addr = format!("{}:{}", host, port);
    let mut kill = sh.kill.subscribe();
    let listener = match TcpListener::bind(&addr).await {
        Ok(l) => {
            *sh.bound.lock().unwrap() = addr;
            sh.bind_error.lock().unwrap().clear();
            emit_state(&app, &sh);
            l
        }
        Err(e) => {
            sh.bound.lock().unwrap().clear();
            *sh.bind_error.lock().unwrap() = e.to_string();
            emit_state(&app, &sh);
            return;
        }
    };
    loop {
        tokio::select! {
            _ = kill.recv() => break,
            r = listener.accept() => {
                if let Ok((stream, peer)) = r {
                    let (app, sh, input) = (app.clone(), sh.clone(), input.clone());
                    tauri::async_runtime::spawn(async move { handle(app, sh, input, stream, peer.ip().to_string()).await; });
                }
            }
        }
    }
}

fn rand_token() -> String {
    (0..4).map(|_| format!("{:08x}", rand::random::<u32>())).collect()
}

async fn handle(app: AppHandle, sh: Arc<Shared>, input: Sender<Cmd>, stream: tokio::net::TcpStream, ip: String) {
    let _ = stream.set_nodelay(true);
    let ws = match accept_async(stream).await {
        Ok(w) => w,
        Err(_) => return,
    };
    let (mut w, mut r) = ws.split();

    // --- blokada po wielu nieudanych próbach PIN ---
    let locked = {
        let f = sh.failures.lock().unwrap();
        f.get(&ip).map(|(n, ts)| *n >= 5 && now() - *ts < 60).unwrap_or(false)
    };
    if locked {
        let _ = w.send(Message::Text(json!({"t":"deny","reason":"locked"}).to_string())).await;
        return;
    }

    // --- hello ---
    let first = match timeout(Duration::from_secs(8), r.next()).await {
        Ok(Some(Ok(Message::Text(t)))) => t,
        _ => return,
    };
    let hello: Value = serde_json::from_str(&first).unwrap_or(Value::Null);
    if hello["t"] != "hello" {
        return;
    }
    let id = hello["id"].as_str().unwrap_or("").to_string();
    let name = hello["name"].as_str().unwrap_or("Telefon").chars().take(40).collect::<String>();
    if id.is_empty() {
        return;
    }
    let token_in = hello["token"].as_str().unwrap_or("");
    let pin_in = hello["pin"].as_str().unwrap_or("");
    let token = {
        let pin = sh.settings.lock().unwrap().pin.clone();
        let mut devs = sh.devices.lock().unwrap();
        let known = devs.iter().position(|d| d.id == id);
        let ok_token = known.map(|i| !token_in.is_empty() && devs[i].token == token_in).unwrap_or(false);
        let ok_pin = !pin_in.is_empty() && pin_in == pin;
        if ok_token || ok_pin {
            let t = match known {
                Some(i) if ok_token => devs[i].token.clone(),
                _ => rand_token(),
            };
            match known {
                Some(i) => {
                    devs[i].token = t.clone();
                    devs[i].name = name.clone();
                    devs[i].last_ip = ip.clone();
                    devs[i].last_seen = now();
                }
                None => devs.push(Device { id: id.clone(), name: name.clone(), token: t.clone(), last_ip: ip.clone(), last_seen: now() }),
            }
            Some(t)
        } else {
            None
        }
    };
    let token = match token {
        Some(t) => {
            sh.failures.lock().unwrap().remove(&ip);
            t
        }
        None => {
            {
                let mut f = sh.failures.lock().unwrap();
                let e = f.entry(ip.clone()).or_insert((0, now()));
                e.0 += 1;
                e.1 = now();
            }
            let reason = if token_in.is_empty() { "pin" } else { "token" };
            let _ = w.send(Message::Text(json!({"t":"deny","reason":reason}).to_string())).await;
            return;
        }
    };
    sh.save();

    // --- rejestracja klienta ---
    let (tx, mut rx) = mpsc::unbounded_channel::<String>();
    {
        let (theme, sens, dead) = {
            let s = sh.settings.lock().unwrap();
            (s.theme.clone(), s.sensitivity, s.deadzone)
        };
        let host = hostname::get().map(|h| h.to_string_lossy().to_string()).unwrap_or_else(|_| "Axis PC".into());
        let sid = sh.settings.lock().unwrap().server_id.clone();
        let _ = tx.send(json!({"t":"welcome","token":token,"theme":theme,"sens":sens,"dead":dead,"host":host,"server_id":sid}).to_string());
        sh.clients.lock().unwrap().insert(
            id.clone(),
            Client { name: name.clone(), ip: ip.clone(), ping: 0, battery: None, charging: false, mode: "idle".into(), tx: tx.clone() },
        );
    }
    emit_state(&app, &sh);
    desktop::sync_overlay(&app, &sh);

    let writer = tauri::async_runtime::spawn(async move {
        while let Some(m) = rx.recv().await {
            if w.send(Message::Text(m)).await.is_err() {
                break;
            }
        }
        let _ = w.close().await;
    });

    let mut kill = sh.kill.subscribe();
    loop {
        tokio::select! {
            _ = kill.recv() => break,
            msg = timeout(Duration::from_secs(15), r.next()) => {
                match msg {
                    Ok(Some(Ok(Message::Text(t)))) => {
                        if let Ok(v) = serde_json::from_str::<Value>(&t) { on_message(&app, &sh, &input, &id, &v); }
                    }
                    Ok(Some(Ok(Message::Close(_)))) | Ok(Some(Err(_))) | Ok(None) | Err(_) => break,
                    _ => {}
                }
            }
        }
    }

    sh.clients.lock().unwrap().remove(&id);
    writer.abort();
    emit_state(&app, &sh);
    desktop::sync_overlay(&app, &sh);
}

fn f(v: &Value, k: &str) -> f32 {
    v[k].as_f64().unwrap_or(0.0) as f32
}

fn on_message(app: &AppHandle, sh: &Arc<Shared>, input: &Sender<Cmd>, id: &str, v: &Value) {
    let sens = sh.settings.lock().unwrap().sensitivity;
    match v["t"].as_str().unwrap_or("") {
        "mm" => {
            let _ = input.send(Cmd::Move(f(v, "dx") * sens, f(v, "dy") * sens));
        }
        "gy" => {
            let _ = input.send(Cmd::Gyro(f(v, "dx") * sens, f(v, "dy") * sens));
        }
        "sc" => {
            let _ = input.send(Cmd::Scroll(f(v, "dx"), f(v, "dy")));
        }
        "mb" => {
            let b = v["b"].as_str().and_then(|s| s.chars().next()).unwrap_or('l');
            let _ = input.send(Cmd::Button(b, v["d"].as_bool().unwrap_or(false)));
        }
        "k" => {
            if let Some(k) = v["k"].as_str() {
                let _ = input.send(Cmd::Key(k.to_string(), v["d"].as_bool().unwrap_or(false)));
            }
        }
        "kt" => {
            if let Some(k) = v["k"].as_str() {
                let _ = input.send(Cmd::Tap(k.to_string()));
            }
        }
        "kc" => {
            if let Some(a) = v["keys"].as_array() {
                let keys: Vec<String> = a.iter().filter_map(|x| x.as_str().map(|s| s.to_string())).collect();
                let _ = input.send(Cmd::Combo(keys));
            }
        }
        "tx" => {
            if let Some(s) = v["s"].as_str() {
                let _ = input.send(Cmd::Text(s.chars().take(500).collect()));
            }
        }
        "rc" => {
            let _ = input.send(Cmd::Recenter);
        }
        "theme" => {
            if let Some(t) = v["id"].as_str() {
                set_theme(app, sh, t, Some(id));
            }
        }
        "cfg" => {
            {
                let mut s = sh.settings.lock().unwrap();
                if let Some(x) = v["sens"].as_f64() {
                    s.sensitivity = (x as f32).clamp(0.1, 5.0);
                }
                if let Some(x) = v["dead"].as_f64() {
                    s.deadzone = (x as f32).clamp(0.0, 1.0);
                }
            }
            sh.save();
            push_cfg(sh);
            emit_state(app, sh);
        }
        "hb" => {
            let mut changed_mode = false;
            if let Some(c) = sh.clients.lock().unwrap().get_mut(id) {
                c.ping = v["ping"].as_u64().unwrap_or(0) as u32;
                c.battery = v["bat"].as_f64().map(|x| x as f32);
                c.charging = v["chg"].as_bool().unwrap_or(false);
                if let Some(m) = v["mode"].as_str() {
                    if c.mode != m {
                        c.mode = m.to_string();
                        changed_mode = true;
                    }
                }
                let _ = c.tx.send(json!({"t":"hb","ts":v["ts"]}).to_string());
            }
            emit_state(app, sh);
            if changed_mode {
                desktop::sync_overlay(app, sh);
            }
        }
        _ => {}
    }
}

pub fn push_cfg(sh: &Shared) {
    let (sens, dead) = {
        let s = sh.settings.lock().unwrap();
        (s.sensitivity, s.deadzone)
    };
    sh.broadcast(&json!({"t":"cfg","sens":sens,"dead":dead}), None);
}

/// Zmiana motywu z dowolnej strony – zapis, rozesłanie do telefonów i do UI na PC.
pub fn set_theme(app: &AppHandle, sh: &Arc<Shared>, theme: &str, except: Option<&str>) {
    if !THEMES.contains(&theme) {
        return;
    }
    sh.settings.lock().unwrap().theme = theme.to_string();
    sh.save();
    sh.broadcast(&json!({"t":"theme","id":theme}), except);
    emit_state(app, sh);
}

/// Adres do pokazania użytkownikowi.
pub fn display_address(sh: &Shared) -> String {
    let s = sh.settings.lock().unwrap();
    format!("{}:{}", netinfo::preferred_ip(&s.iface), s.port)
}
