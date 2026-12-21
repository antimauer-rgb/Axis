//! Funkcje tylko-desktopowe: tray, okno główne, overlay środka żyroskopu.
use crate::state::Shared;
use tauri::{
    image::Image,
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Manager, WebviewUrl, WebviewWindowBuilder,
};

pub fn show_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.show();
        let _ = w.unminimize();
        let _ = w.set_focus();
    }
}

pub fn hide_main(app: &AppHandle) {
    if let Some(w) = app.get_webview_window("main") {
        let _ = w.hide();
    }
}

pub fn setup_tray(app: &AppHandle) -> tauri::Result<()> {
    let show = MenuItem::with_id(app, "show", "Pokaż Axis", true, None::<&str>)?;
    let hide = MenuItem::with_id(app, "hide", "Ukryj do traya", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Zakończ", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&show, &hide, &quit])?;
    let icon = Image::from_bytes(include_bytes!("../icons/tray.png"))?;
    TrayIconBuilder::with_id("axis-tray")
        .icon(icon)
        .tooltip("Axis – Innovative Remote Control")
        .menu(&menu)
        .show_menu_on_left_click(false)
        .on_menu_event(|app, ev| match ev.id.as_ref() {
            "show" => show_main(app),
            "hide" => hide_main(app),
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, ev| {
            if let TrayIconEvent::Click { button: MouseButton::Left, button_state: MouseButtonState::Up, .. } = ev {
                show_main(tray.app_handle());
            }
        })
        .build(app)?;
    Ok(())
}

/// Pokazuje / ukrywa przezroczysty overlay z celownikiem środka żyroskopu na monitorze serwera.
pub fn sync_overlay(app: &AppHandle, sh: &Shared) {
    let want = {
        let overlay = sh.settings.lock().unwrap().overlay;
        overlay && sh.clients.lock().unwrap().values().any(|c| c.mode == "gyro")
    };
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        if let Some(w) = app.get_webview_window("overlay") {
            if want {
                place(&app, &w);
                let _ = w.show();
            } else {
                let _ = w.hide();
            }
            return;
        }
        if !want {
            return;
        }
        let built = WebviewWindowBuilder::new(&app, "overlay", WebviewUrl::App("index.html".into()))
            .title("Axis overlay")
            .transparent(true)
            .decorations(false)
            .always_on_top(true)
            .skip_taskbar(true)
            .shadow(false)
            .focused(false)
            .resizable(false)
            .visible(false)
            .initialization_script("window.__AXIS_OVERLAY__ = true;")
            .build();
        if let Ok(w) = built {
            place(&app, &w);
            let _ = w.set_ignore_cursor_events(true);
            let _ = w.show();
        }
    });
}

fn place(app: &AppHandle, w: &tauri::WebviewWindow) {
    if let Ok(Some(m)) = app.primary_monitor() {
        let _ = w.set_position(*m.position());
        let _ = w.set_size(*m.size());
    }
}
