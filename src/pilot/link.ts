import { invoke } from "@tauri-apps/api/core";
import { useSyncExternalStore } from "react";
import { getTheme, setLocalChangeHandler, setTheme } from "../themeStore";

export type LinkState = "idle" | "searching" | "connecting" | "online" | "denied" | "error";
export interface Found { id: string; name: string; ip: string; port: number }
export interface SavedServer { id: string; name: string; ip: string; port: number; token: string }

interface Snapshot {
  state: LinkState; server: SavedServer | null; ping: number; reason: string; found: Found[];
  sens: number; dead: number; mode: string; auto: boolean;
}

const LS = { id: "axis.deviceId", servers: "axis.servers", last: "axis.lastServer" };
const read = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* */ } };

function deviceId(): string {
  let id = read<string>(LS.id, "");
  if (!id) { id = "ph-" + Math.random().toString(16).slice(2, 10) + Date.now().toString(16).slice(-4); write(LS.id, id); }
  return id;
}

function deviceName(): string {
  const ua = navigator.userAgent;
  if (/iPad/i.test(ua)) return "iPad";
  if (/iPhone/i.test(ua)) return "iPhone";
  if (/Android/i.test(ua)) return "Android";
  return "Telefon";
}

class Link {
  private ws: WebSocket | null = null;
  private snap: Snapshot = { state: "idle", server: null, ping: 0, reason: "", found: [], sens: 1, dead: 0.15, mode: "idle", auto: true };
  private subs = new Set<() => void>();
  private retry: number | null = null;
  private hb: number | null = null;
  private scan: number | null = null;
  private wantOnline = false;
  private pendingPin = "";
  private lastRtt = 0;
  private battery: { level: number; charging: boolean } | null = null;

  constructor() {
    setLocalChangeHandler((id) => this.send({ t: "theme", id }));
    const nav = navigator as any;
    nav.getBattery?.().then((b: any) => {
      const upd = () => (this.battery = { level: b.level, charging: b.charging });
      upd();
      b.addEventListener("levelchange", upd);
      b.addEventListener("chargingchange", upd);
    }).catch(() => {});
  }

  subscribe = (fn: () => void) => { this.subs.add(fn); return () => this.subs.delete(fn); };
  get = () => this.snap;
  private set(p: Partial<Snapshot>) { this.snap = { ...this.snap, ...p }; this.subs.forEach((f) => f()); }

  saved(): SavedServer[] { return read<SavedServer[]>(LS.servers, []); }
  private store(s: SavedServer) {
    const list = this.saved().filter((x) => x.id !== s.id);
    list.unshift(s);
    write(LS.servers, list.slice(0, 8));
    write(LS.last, s.id);
  }
  forget(id: string) { write(LS.servers, this.saved().filter((x) => x.id !== id)); this.set({}); }

  /** Start aplikacji: łączy się z ostatnim serwerem i jednocześnie skanuje sieć. */
  boot() {
    const last = read<string>(LS.last, "");
    const s = this.saved().find((x) => x.id === last) ?? this.saved()[0];
    this.wantOnline = true;
    if (s) this.open(s, "");
    this.startScan();
  }

  async discover(ms = 2500): Promise<Found[]> {
    try { return await invoke<Found[]>("discover", { timeoutMs: ms }); } catch { return []; }
  }

  private startScan() {
    if (this.scan) return;
    const tick = async () => {
      if (this.snap.state === "online" || this.snap.state === "connecting") return;
      if (this.snap.state !== "denied") this.set({ state: this.snap.server ? this.snap.state : "searching" });
      const found = await this.discover(2200);
      this.set({ found });
      // zapamiętany serwer w sieci (nawet pod nowym IP) → połącz automatycznie
      const cur = this.get().state as LinkState;
      if (this.wantOnline && cur !== "online" && cur !== "connecting") {
        const known = this.saved().find((s) => found.some((f) => f.id === s.id));
        if (known) {
          const f = found.find((x) => x.id === known.id)!;
          this.open({ ...known, ip: f.ip, port: f.port, name: f.name }, "");
        }
      }
    };
    tick();
    this.scan = window.setInterval(tick, 4500);
  }
  rescan() { return this.discover(2500).then((found) => this.set({ found })); }

  connectManual(ip: string, port: number, pin: string) {
    this.wantOnline = true;
    this.open({ id: `manual-${ip}:${port}`, name: ip, ip, port, token: "" }, pin);
  }
  connectFound(f: Found, pin: string) {
    const known = this.saved().find((s) => s.id === f.id);
    this.wantOnline = true;
    this.open({ id: f.id, name: f.name, ip: f.ip, port: f.port, token: known?.token ?? "" }, pin);
  }

  private open(s: SavedServer, pin: string) {
    this.close(false);
    this.pendingPin = pin;
    this.set({ state: "connecting", server: s, reason: "" });
    let ws: WebSocket;
    try { ws = new WebSocket(`ws://${s.ip}:${s.port}`); } catch { this.fail("error", "Nieprawidłowy adres"); return; }
    this.ws = ws;
    ws.onopen = () => ws.send(JSON.stringify({ t: "hello", id: deviceId(), name: deviceName(), token: s.token || undefined, pin: pin || undefined }));
    ws.onmessage = (e) => this.onMsg(s, JSON.parse(e.data));
    ws.onerror = () => {};
    ws.onclose = () => {
      if (this.ws !== ws) return;
      this.ws = null;
      this.stopHb();
      if (this.snap.state === "denied") return;
      this.set({ state: this.wantOnline ? "error" : "idle", reason: this.snap.reason || "Rozłączono", ping: 0, mode: "idle" });
      this.scheduleRetry();
    };
  }

  private onMsg(s: SavedServer, m: any) {
    switch (m.t) {
      case "welcome": {
        const saved = { ...s, token: m.token, name: m.host || s.name, id: m.server_id || s.id };
        this.store(saved);
        this.set({ state: "online", server: saved, reason: "", sens: m.sens, dead: m.dead });
        if (m.theme) setTheme(m.theme, "remote"); // serwer pamięta motyw → przywracany na obu urządzeniach
        this.startHb();
        break;
      }
      case "deny": {
        const reason = m.reason === "pin" ? "Błędny PIN" : m.reason === "token" ? "Telefon nie jest już zapamiętany – wpisz PIN" : m.reason === "locked" ? "Zbyt wiele prób – odczekaj minutę" : "Odrzucono";
        // zapamiętany token nieważny → usuń go, żeby poprosić o PIN
        if (m.reason === "token" || m.reason === "forgotten") write(LS.servers, this.saved().map((x) => (x.id === s.id ? { ...x, token: "" } : x)));
        this.set({ state: "denied", reason });
        this.ws?.close();
        break;
      }
      case "theme": setTheme(m.id, "remote"); break;
      case "cfg": this.set({ sens: m.sens, dead: m.dead }); break;
      case "hb": this.lastRtt = Math.max(0, Date.now() - (m.ts as number)); this.set({ ping: this.lastRtt }); break;
    }
  }

  private startHb() {
    this.stopHb();
    const beat = () => this.send({ t: "hb", ts: Date.now(), ping: this.lastRtt, bat: this.battery?.level ?? null, chg: this.battery?.charging ?? false, mode: this.snap.mode });
    beat();
    this.hb = window.setInterval(beat, 3000);
  }
  private stopHb() { if (this.hb) { clearInterval(this.hb); this.hb = null; } }
  private scheduleRetry() {
    if (this.retry || !this.wantOnline) return;
    this.retry = window.setTimeout(() => {
      this.retry = null;
      const s = this.snap.server;
      if (s && this.wantOnline && this.snap.state !== "online" && this.snap.state !== "denied") this.open(s, this.pendingPin);
    }, 1800);
  }
  private fail(state: LinkState, reason: string) { this.set({ state, reason }); }

  setMode(mode: string) { if (this.snap.mode !== mode) { this.snap = { ...this.snap, mode }; this.subs.forEach((f) => f()); this.send({ t: "hb", ts: Date.now(), ping: this.lastRtt, bat: this.battery?.level ?? null, chg: this.battery?.charging ?? false, mode }); } }

  send(o: Record<string, unknown>) { if (this.ws && this.ws.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(o)); }

  close(manual = true) {
    if (manual) this.wantOnline = false;
    this.stopHb();
    if (this.retry) { clearTimeout(this.retry); this.retry = null; }
    const w = this.ws; this.ws = null;
    try { w?.close(); } catch { /* */ }
    if (manual) this.set({ state: "idle", ping: 0, mode: "idle" });
  }
  disconnect() { this.close(true); }
}

export const link = new Link();
export const useLink = () => useSyncExternalStore(link.subscribe, link.get);
export { getTheme };
