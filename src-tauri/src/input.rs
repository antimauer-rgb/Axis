//! Emulacja myszy i klawiatury (osobny wątek – Enigo nie jest Send na każdej platformie).
use enigo::{Axis, Button, Coordinate, Direction, Enigo, Key, Keyboard, Mouse, Settings};
use std::sync::mpsc::{channel, Sender};

pub enum Cmd {
    Move(f32, f32),
    Gyro(f32, f32),
    Button(char, bool),
    Scroll(f32, f32),
    Key(String, bool),
    Tap(String),
    Combo(Vec<String>),
    Text(String),
    Recenter,
}

pub fn parse_key(k: &str) -> Option<Key> {
    let l = k.to_lowercase();
    Some(match l.as_str() {
        "ctrl" | "control" => Key::Control,
        "alt" => Key::Alt,
        "shift" => Key::Shift,
        "meta" | "win" | "cmd" | "super" => Key::Meta,
        "tab" => Key::Tab,
        "esc" | "escape" => Key::Escape,
        "enter" | "return" => Key::Return,
        "backspace" => Key::Backspace,
        "delete" | "del" => Key::Delete,
        "space" => Key::Space,
        "up" => Key::UpArrow,
        "down" => Key::DownArrow,
        "left" => Key::LeftArrow,
        "right" => Key::RightArrow,
        "home" => Key::Home,
        "end" => Key::End,
        "pgup" => Key::PageUp,
        "pgdn" => Key::PageDown,
        "caps" => Key::CapsLock,
        "f1" => Key::F1,
        "f2" => Key::F2,
        "f3" => Key::F3,
        "f4" => Key::F4,
        "f5" => Key::F5,
        "f6" => Key::F6,
        "f7" => Key::F7,
        "f8" => Key::F8,
        "f9" => Key::F9,
        "f10" => Key::F10,
        "f11" => Key::F11,
        "f12" => Key::F12,
        "playpause" => Key::MediaPlayPause,
        "next" => Key::MediaNextTrack,
        "prev" => Key::MediaPrevTrack,
        s if s.chars().count() == 1 => Key::Unicode(s.chars().next().unwrap()),
        _ => return None,
    })
}

/// Głośność: klawisze systemowe na Windows, polecenia systemowe na pozostałych.
fn volume(action: &str) {
    #[cfg(target_os = "windows")]
    {
        let _ = action;
    }
    #[cfg(target_os = "macos")]
    {
        let script = match action {
            "volup" => "set volume output volume ((output volume of (get volume settings)) + 6)",
            "voldown" => "set volume output volume ((output volume of (get volume settings)) - 6)",
            _ => "set volume output muted not (output muted of (get volume settings))",
        };
        let _ = std::process::Command::new("osascript").args(["-e", script]).spawn();
    }
    #[cfg(all(unix, not(target_os = "macos")))]
    {
        let args: Vec<&str> = match action {
            "volup" => vec!["set-sink-volume", "@DEFAULT_SINK@", "+5%"],
            "voldown" => vec!["set-sink-volume", "@DEFAULT_SINK@", "-5%"],
            _ => vec!["set-sink-mute", "@DEFAULT_SINK@", "toggle"],
        };
        let _ = std::process::Command::new("pactl").args(args).spawn();
    }
}

#[cfg(target_os = "windows")]
fn win_volume_key(action: &str) -> Option<Key> {
    Some(match action {
        "volup" => Key::VolumeUp,
        "voldown" => Key::VolumeDown,
        "mute" => Key::VolumeMute,
        _ => return None,
    })
}

pub fn spawn() -> Sender<Cmd> {
    let (tx, rx) = channel::<Cmd>();
    std::thread::spawn(move || {
        let mut en = match Enigo::new(&Settings::default()) {
            Ok(e) => e,
            Err(_) => return,
        };
        let (mut ax, mut ay, mut sx, mut sy) = (0f32, 0f32, 0f32, 0f32);
        while let Ok(cmd) = rx.recv() {
            match cmd {
                Cmd::Move(dx, dy) | Cmd::Gyro(dx, dy) => {
                    ax += dx;
                    ay += dy;
                    let (ix, iy) = (ax.trunc() as i32, ay.trunc() as i32);
                    ax -= ix as f32;
                    ay -= iy as f32;
                    if ix != 0 || iy != 0 {
                        let _ = en.move_mouse(ix, iy, Coordinate::Rel);
                    }
                }
                Cmd::Button(b, down) => {
                    let btn = match b {
                        'r' => Button::Right,
                        'm' => Button::Middle,
                        _ => Button::Left,
                    };
                    let _ = en.button(btn, if down { Direction::Press } else { Direction::Release });
                }
                Cmd::Scroll(dx, dy) => {
                    sx += dx;
                    sy += dy;
                    let (ix, iy) = (sx.trunc() as i32, sy.trunc() as i32);
                    sx -= ix as f32;
                    sy -= iy as f32;
                    if iy != 0 {
                        let _ = en.scroll(iy, Axis::Vertical);
                    }
                    if ix != 0 {
                        let _ = en.scroll(ix, Axis::Horizontal);
                    }
                }
                Cmd::Key(k, down) => {
                    if let Some(key) = parse_key(&k) {
                        let _ = en.key(key, if down { Direction::Press } else { Direction::Release });
                    }
                }
                Cmd::Tap(k) => {
                    #[cfg(target_os = "windows")]
                    if let Some(key) = win_volume_key(&k) {
                        let _ = en.key(key, Direction::Click);
                        continue;
                    }
                    if matches!(k.as_str(), "volup" | "voldown" | "mute") {
                        volume(&k);
                    } else if let Some(key) = parse_key(&k) {
                        let _ = en.key(key, Direction::Click);
                    }
                }
                Cmd::Combo(keys) => {
                    let parsed: Vec<Key> = keys.iter().filter_map(|k| parse_key(k)).collect();
                    for k in &parsed {
                        let _ = en.key(*k, Direction::Press);
                    }
                    for k in parsed.iter().rev() {
                        let _ = en.key(*k, Direction::Release);
                    }
                }
                Cmd::Text(s) => {
                    let _ = en.text(&s);
                }
                Cmd::Recenter => {
                    if let Ok((w, h)) = en.main_display() {
                        let _ = en.move_mouse(w / 2, h / 2, Coordinate::Abs);
                    }
                }
            }
        }
    });
    tx
}
