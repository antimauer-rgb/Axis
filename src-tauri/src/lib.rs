mod discovery;
mod netinfo;

#[cfg(desktop)]
mod desktop;
#[cfg(desktop)]
mod input;
#[cfg(desktop)]
mod server;
#[cfg(desktop)]
mod state;

use discovery::Found;
#[cfg(desktop)]
use tauri::Manager;

#[tauri::command]
async fn discover(timeout_ms: u64) -> Vec<Found> {
    discovery::discover(timeout_ms).await
}

#[tauri::command]
fn platform() -> String {
    if cfg!(target_os = "ios") {
        "ios".into()
    } else if cfg!(target_os = "android") {
        "android".into()
    } else {
        "desktop".into()
    }
}

#[cfg(desktop)]
mod cmds {
    use super::*;
    use crate::{input::Cmd, server, state::Shared};
    use serde_json::{json, Value};
    use std::sync::{mpsc::Sender, Arc};
    use tauri::{AppHandle, Manager, State};
    use tauri_plugin_autostart::ManagerExt;

    pub struct AppState {
        pub sh: Arc<Shared>,
        pub input: Sender<Cmd>,
    }

    fn full(sh: &Shared) -> Value {
        let mut v = sh.snapshot();
        v["interfaces"] = json!(netinfo::interfaces());
        v["address"] = json!(server::display_address(sh));
        v
    }

    #[tauri::command]
    pub fn get_state(st: State<AppState>) -> Value {
        full(&st.sh)
    }

    #[tauri::command]
    pub fn set_theme(app: AppHandle, st: State<AppState>, id: String) {
        server::set_theme(&app, &st.sh, &id, None);
    }

    #[tauri::command]
    pub fn recenter(st: State<AppState>) {
        let _ = st.input.send(Cmd::Recenter);
    }

    #[tauri::command]
    pub fn forget_device(app: AppHandle, st: State<AppState>, id: String) {
        st.sh.devices.lock().unwrap().retain(|d| d.id != id);
        // rozłącz aktywnego klienta o tym id
        if let Some(c) = st.sh.clients.lock().unwrap().get(&id) {
            let _ = c.tx.send(json!({"t":"deny","reason":"forgotten"}).to_string());
        }
        st.sh.save();
        server::emit_state(&app, &st.sh);
    }

    #[tauri::command]
    pub fn set_settings(app: AppHandle, st: State<AppState>, patch: Value) -> Result<Value, String> {
        let mut restart = false;
        let mut autostart: Option<bool> = None;
        {
            let mut s = st.sh.settings.lock().unwrap();
            if let Some(p) = patch["port"].as_u64() {
                if !(1024..=65535).contains(&p) {
                    return Err("Port musi mieścić się w zakresie 1024–65535".into());
                }
                if s.port != p as u16 {
                    s.port = p as u16;
                    restart = true;
                }
            }
            if let Some(p) = patch["pin"].as_str() {
                if p.len() < 4 || p.len() > 8 || !p.chars().all(|c| c.is_ascii_digit()) {
                    return Err("PIN musi mieć 4–8 cyfr".into());
                }
                s.pin = p.to_string();
            }
            if let Some(m) = patch["mode"].as_str() {
                if ["lan", "local", "remote"].contains(&m) && s.mode != m {
                    s.mode = m.to_string();
                    restart = true;
                }
            }
            if let Some(i) = patch["iface"].as_str() {
                if s.iface != i {
                    s.iface = i.to_string();
                    restart = true;
                }
            }
            if let Some(x) = patch["sensitivity"].as_f64() {
                s.sensitivity = (x as f32).clamp(0.1, 5.0);
            }
            if let Some(x) = patch["deadzone"].as_f64() {
                s.deadzone = (x as f32).clamp(0.0, 1.0);
            }
            if let Some(b) = patch["autostart"].as_bool() {
                s.autostart = b;
                autostart = Some(b);
            }
            if let Some(b) = patch["start_minimized"].as_bool() {
                s.start_minimized = b;
            }
            if let Some(b) = patch["close_to_tray"].as_bool() {
                s.close_to_tray = b;
            }
            if let Some(b) = patch["overlay"].as_bool() {
                s.overlay = b;
            }
        }
        st.sh.save();
        if let Some(b) = autostart {
            let m = app.autolaunch();
            let _ = if b { m.enable() } else { m.disable() };
        }
        if restart {
            server::restart(app.clone(), st.sh.clone(), st.input.clone());
        }
        server::push_cfg(&st.sh);
        desktop::sync_overlay(&app, &st.sh);
        server::emit_state(&app, &st.sh);
        Ok(full(&st.sh))
    }

    #[tauri::command]
    pub fn hide_to_tray(app: AppHandle) {
        desktop::hide_main(&app);
    }

    #[tauri::command]
    pub fn quit_app(app: AppHandle) {
        app.exit(0);
    }

    #[tauri::command]
    pub async fn public_ip() -> Result<String, String> {
        netinfo::public_ip().await
    }

    pub fn on_close(app: &AppHandle, ev: &tauri::WindowEvent, label: &str) {
        if label != "main" {
            return;
        }
        if let tauri::WindowEvent::CloseRequested { api, .. } = ev {
            let to_tray = app.state::<AppState>().sh.settings.lock().unwrap().close_to_tray;
            if to_tray {
                api.prevent_close();
                desktop::hide_main(app);
            }
        }
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let builder = tauri::Builder::default();

    #[cfg(desktop)]
    let builder = builder
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| desktop::show_main(app)))
        .plugin(tauri_plugin_autostart::init(
            tauri_plugin_autostart::MacosLauncher::LaunchAgent,
            Some(vec!["--minimized"]),
        ))
        .on_window_event(|window, ev| {
            cmds::on_close(window.app_handle(), ev, window.label());
        })
        .invoke_handler(tauri::generate_handler![
            discover,
            platform,
            cmds::get_state,
            cmds::set_theme,
            cmds::set_settings,
            cmds::forget_device,
            cmds::recenter,
            cmds::hide_to_tray,
            cmds::quit_app,
            cmds::public_ip
        ])
        .setup(|app| {
            use std::sync::Arc;
            use tauri::Manager;
            let dir = app.path().app_data_dir().unwrap_or_else(|_| std::env::temp_dir().join("axis"));
            let sh = Arc::new(state::Shared::load(dir));
            let input = input::spawn();
            app.manage(cmds::AppState { sh: sh.clone(), input: input.clone() });
            desktop::setup_tray(app.handle())?;
            discovery::spawn_responder(sh.clone());
            server::restart(app.handle().clone(), sh.clone(), input);
            let start_min = sh.settings.lock().unwrap().start_minimized;
            if start_min {
                if let Some(w) = app.get_webview_window("main") {
                    let _ = w.minimize();
                }
            }
            Ok(())
        });

    #[cfg(mobile)]
    let builder = builder
        .plugin(tauri_plugin_haptics::init())
        .invoke_handler(tauri::generate_handler![discover, platform]);

    builder.run(tauri::generate_context!()).expect("błąd uruchamiania Axis");
}
