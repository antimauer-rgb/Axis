//! Stan serwera Axis: ustawienia, zapamiętane telefony, aktywni klienci. Zapis do axis.json.
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::{
    collections::HashMap,
    path::PathBuf,
    sync::{atomic::AtomicU32, Mutex},
    time::{SystemTime, UNIX_EPOCH},
};
use tokio::sync::{broadcast, mpsc::UnboundedSender};

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(default)]
pub struct Settings {
    pub port: u16,
    pub pin: String,
    pub theme: String,
    pub sensitivity: f32,
    pub deadzone: f32,
    pub mode: String,  // "lan" | "local" | "remote"
    pub iface: String, // IPv4 wybranej karty ("" = auto)
    pub autostart: bool,
    pub start_minimized: bool,
    pub close_to_tray: bool,
    pub overlay: bool,
    pub server_id: String,
}

impl Default for Settings {
    fn default() -> Self {
        let pin: u32 = rand::random::<u32>() % 9000 + 1000;
        Self {
            port: 47800,
            pin: pin.to_string(),
            theme: "segesta".into(),
            sensitivity: 1.0,
            deadzone: 0.15,
            mode: "lan".into(),
            iface: String::new(),
            autostart: false,
            start_minimized: true,
            close_to_tray: true,
            overlay: true,
            server_id: format!("axis-{:08x}", rand::random::<u32>()),
        }
    }
}

#[derive(Serialize, Deserialize, Clone, Debug)]
pub struct Device {
    pub id: String,
    pub name: String,
    pub token: String,
    pub last_ip: String,
    pub last_seen: u64,
}

#[derive(Clone)]
pub struct Client {
    pub name: String,
    pub ip: String,
    pub ping: u32,
    pub battery: Option<f32>,
    pub charging: bool,
    pub mode: String,
    pub tx: UnboundedSender<String>,
}

#[derive(Serialize, Deserialize, Default)]
struct Disk {
    settings: Settings,
    devices: Vec<Device>,
}

pub struct Shared {
    pub settings: Mutex<Settings>,
    pub devices: Mutex<Vec<Device>>,
    pub clients: Mutex<HashMap<String, Client>>,
    pub path: PathBuf,
    pub kill: broadcast::Sender<()>,
    pub bound: Mutex<String>,
    pub bind_error: Mutex<String>,
    pub failures: Mutex<HashMap<String, (u32, u64)>>,
    pub generation: AtomicU32,
}

pub fn now() -> u64 {
    SystemTime::now().duration_since(UNIX_EPOCH).map(|d| d.as_secs()).unwrap_or(0)
}

impl Shared {
    pub fn load(dir: PathBuf) -> Self {
        let _ = std::fs::create_dir_all(&dir);
        let path = dir.join("axis.json");
        let disk: Disk = std::fs::read_to_string(&path)
            .ok()
            .and_then(|s| serde_json::from_str(&s).ok())
            .unwrap_or_default();
        let (kill, _) = broadcast::channel(8);
        let sh = Self {
            settings: Mutex::new(disk.settings),
            devices: Mutex::new(disk.devices),
            clients: Mutex::new(HashMap::new()),
            path,
            kill,
            bound: Mutex::new(String::new()),
            bind_error: Mutex::new(String::new()),
            failures: Mutex::new(HashMap::new()),
            generation: AtomicU32::new(0),
        };
        sh.save();
        sh
    }

    pub fn save(&self) {
        let disk = Disk {
            settings: self.settings.lock().unwrap().clone(),
            devices: self.devices.lock().unwrap().clone(),
        };
        if let Ok(s) = serde_json::to_string_pretty(&disk) {
            let _ = std::fs::write(&self.path, s);
        }
    }

    /// Pełny snapshot dla UI (zdarzenie "state").
    pub fn snapshot(&self) -> Value {
        let s = self.settings.lock().unwrap().clone();
        let devices = self.devices.lock().unwrap().clone();
        let clients = self.clients.lock().unwrap();
        let online: Vec<Value> = clients
            .iter()
            .map(|(id, c)| {
                json!({"id": id, "name": c.name, "ip": c.ip, "ping": c.ping,
                       "battery": c.battery, "charging": c.charging, "mode": c.mode})
            })
            .collect();
        let dev: Vec<Value> = devices
            .iter()
            .map(|d| {
                json!({"id": d.id, "name": d.name, "last_ip": d.last_ip, "last_seen": d.last_seen,
                       "online": clients.contains_key(&d.id)})
            })
            .collect();
        json!({
            "settings": s,
            "devices": dev,
            "clients": online,
            "bound": *self.bound.lock().unwrap(),
            "bind_error": *self.bind_error.lock().unwrap(),
        })
    }

    pub fn broadcast(&self, msg: &Value, except: Option<&str>) {
        let text = msg.to_string();
        for (id, c) in self.clients.lock().unwrap().iter() {
            if Some(id.as_str()) != except {
                let _ = c.tx.send(text.clone());
            }
        }
    }
}
