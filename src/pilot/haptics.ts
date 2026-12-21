import { impactFeedback, selectionFeedback } from "@tauri-apps/plugin-haptics";

let enabled = true;
export const setHaptics = (v: boolean) => { enabled = v; };

/** Haptyka: plugin Tauri (iOS) z awaryjnym navigator.vibrate. */
export function tick(style: "light" | "medium" | "heavy" = "light") {
  if (!enabled) return;
  impactFeedback(style).catch(() => { try { navigator.vibrate?.(style === "light" ? 8 : 16); } catch { /* */ } });
}
export function select() {
  if (!enabled) return;
  selectionFeedback().catch(() => { try { navigator.vibrate?.(6); } catch { /* */ } });
}
