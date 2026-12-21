import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { useEffect, useState } from "react";
import { setTheme } from "../themeStore";

export interface Settings {
  port: number; pin: string; theme: string; sensitivity: number; deadzone: number;
  mode: "lan" | "local" | "remote"; iface: string; autostart: boolean; start_minimized: boolean;
  close_to_tray: boolean; overlay: boolean; server_id: string;
}
export interface Iface { name: string; ip: string; broadcast: string; kind: "wifi" | "ethernet" | "other" }
export interface Client { id: string; name: string; ip: string; ping: number; battery: number | null; charging: boolean; mode: string }
export interface DeviceInfo { id: string; name: string; last_ip: string; last_seen: number; online: boolean }
export interface ServerState {
  settings: Settings; devices: DeviceInfo[]; clients: Client[]; bound: string; bind_error: string;
  interfaces: Iface[]; address: string;
}

export const getState = () => invoke<ServerState>("get_state");
export const patchSettings = (patch: Partial<Settings>) => invoke<ServerState>("set_settings", { patch });
export const pushTheme = (id: string) => invoke("set_theme", { id });
export const forgetDevice = (id: string) => invoke("forget_device", { id });
export const recenter = () => invoke("recenter");
export const hideToTray = () => invoke("hide_to_tray");
export const quitApp = () => invoke("quit_app");
export const publicIp = () => invoke<string>("public_ip");

const DEMO: ServerState = {
  settings: { port: 47800, pin: "4821", theme: "segesta", sensitivity: 1, deadzone: 0.15, mode: "lan", iface: "", autostart: false, start_minimized: true, close_to_tray: true, overlay: true, server_id: "axis-demo" },
  devices: [{ id: "ph-1", name: "iPhone", last_ip: "192.168.1.42", last_seen: Math.floor(Date.now() / 1000), online: true }],
  clients: [{ id: "ph-1", name: "iPhone", ip: "192.168.1.42", ping: 12, battery: null, charging: false, mode: "gyro" }],
  bound: "0.0.0.0:47800", bind_error: "",
  interfaces: [{ name: "Wi-Fi", ip: "192.168.1.20", broadcast: "192.168.1.255", kind: "wifi" }, { name: "Ethernet", ip: "10.0.0.5", broadcast: "10.0.0.255", kind: "ethernet" }],
  address: "192.168.1.20:47800",
};

/** Stan serwera z Rusta + nasłuch zdarzeń "state" (zmiana motywu na telefonie aktualizuje PC natychmiast). */
export function useServerState() {
  const [state, setState] = useState<ServerState | null>(null);
  useEffect(() => {
    let alive = true;
    const refresh = () => getState().then((s) => alive && merge(s)).catch(() => {});
    const merge = (s: Partial<ServerState>) => {
      setState((prev) => {
        const next = { ...(prev ?? ({} as ServerState)), ...s } as ServerState;
        // snapshot z eventu nie ma interfejsów – zachowaj poprzednie
        return next;
      });
      const th = (s as ServerState).settings?.theme;
      if (th) setTheme(th, "remote");
    };
    const inTauri = !!(window as any).__TAURI_INTERNALS__;
    if (!inTauri) {
      // podgląd w przeglądarce (bez Tauri): dane demonstracyjne
      merge(DEMO);
      return () => { alive = false; };
    }
    refresh();
    const un = listen<ServerState>("state", (e) => alive && merge(e.payload));
    const iv = setInterval(refresh, 6000); // odświeża listę interfejsów i adres
    return () => {
      alive = false;
      clearInterval(iv);
      un.then((f) => f());
    };
  }, []);
  return state;
}
