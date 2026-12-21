import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import ThemeLayer from "../components/ThemeLayer";
import Splash from "../components/Splash";
import ThemePicker from "../components/ThemePicker";
import { Dot, Panel, Slider, Title, Toggle } from "../components/ui";
import { setLocalChangeHandler, setTheme, useTheme } from "../themeStore";
import { THEME_MAP } from "../themes";
import { Client, forgetDevice, hideToTray, patchSettings, publicIp, pushTheme, quitApp, recenter, useServerState } from "./api";

type Tab = "status" | "net" | "devices" | "settings" | "themes";
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "status", label: "Status", icon: "◉" },
  { id: "net", label: "Sieć", icon: "⌁" },
  { id: "devices", label: "Telefony", icon: "▯" },
  { id: "settings", label: "Ustawienia", icon: "⚙" },
  { id: "themes", label: "Motywy", icon: "✦" },
];

/** Czeka, aż okno faktycznie zostanie pokazane (start zminimalizowany), by splash był widoczny. */
function useFirstVisible() {
  const [vis, setVis] = useState(() => document.visibilityState === "visible" && document.hasFocus());
  useEffect(() => {
    if (vis) return;
    const check = () => { if (document.visibilityState === "visible") setVis(true); };
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    const t = setTimeout(check, 400);
    return () => { document.removeEventListener("visibilitychange", check); window.removeEventListener("focus", check); clearTimeout(t); };
  }, [vis]);
  return vis;
}

export default function ServerApp() {
  const st = useServerState();
  const visible = useFirstVisible();
  const [booted, setBooted] = useState(false);
  const [tab, setTab] = useState<Tab>("status");
  const themeId = useTheme();

  useEffect(() => {
    setLocalChangeHandler((id) => void pushTheme(id));
    return () => setLocalChangeHandler(null);
  }, []);

  const online = (st?.clients.length ?? 0) > 0;
  const showSplash = !booted && visible;

  return (
    <div className="h-full w-full">
      <ThemeLayer />
      <AnimatePresence>{showSplash && <Splash key="splash" onDone={() => setBooted(true)} />}</AnimatePresence>
      <motion.div className="flex h-full" initial={{ opacity: 0 }} animate={{ opacity: booted ? 1 : 0 }} transition={{ duration: 0.8 }}>
        {/* pasek boczny */}
        <aside className="glass m-4 mr-0 flex w-[210px] shrink-0 flex-col p-4" style={{ borderRadius: 26 }}>
          <div className="flex items-center gap-3 px-1 pb-5 pt-1" data-tauri-drag-region>
            <img src="/logo-512.png" className="h-11 w-11 rounded-[14px]" style={{ boxShadow: "0 0 22px var(--glow)" }} draggable={false} />
            <div>
              <div className="text-lg font-extrabold tracking-[0.25em]">AXIS</div>
              <div className="text-[9px] tracking-[0.2em] uppercase" style={{ color: "var(--muted)" }}>Server</div>
            </div>
          </div>
          <nav className="flex flex-1 flex-col gap-1.5">
            {TABS.map((t) => (
              <button key={t.id} onClick={() => setTab(t.id)} className="relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-left text-sm font-semibold cursor-pointer" style={{ color: tab === t.id ? "var(--text)" : "var(--muted)" }}>
                {tab === t.id && <motion.span layoutId="navbg" className="absolute inset-0 rounded-2xl border" style={{ background: "linear-gradient(135deg, color-mix(in srgb, var(--accent) 30%, transparent), color-mix(in srgb, var(--accent2) 18%, transparent))", borderColor: "var(--border)", boxShadow: "0 0 20px -6px var(--glow)" }} transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
                <span className="relative w-5 text-center text-base" style={{ color: tab === t.id ? "var(--accent)" : undefined }}>{t.icon}</span>
                <span className="relative">{t.label}</span>
              </button>
            ))}
          </nav>
          <div className="mt-3 rounded-2xl p-3 text-xs" style={{ background: "rgba(0,0,0,.25)", border: "1px solid var(--border)" }}>
            <div className="flex items-center gap-2 font-semibold"><Dot state={online ? "online" : st?.bound ? "wait" : "off"} />{online ? `Połączono (${st!.clients.length})` : st?.bound ? "Nasłuchuje…" : "Serwer wyłączony"}</div>
            <div className="mt-1" style={{ color: "var(--muted)" }}>Motyw: {THEME_MAP[themeId]?.name}</div>
          </div>
          <button className="btn btn-ghost mt-3 w-full text-sm" onClick={() => hideToTray()}>⤓ Minimalizuj do traya</button>
          <button className="mt-2 text-xs underline cursor-pointer" style={{ color: "var(--muted)" }} onClick={() => quitApp()}>Zakończ aplikację</button>
        </aside>

        <main className="relative flex-1 overflow-y-auto p-4 pl-5" style={{ minWidth: 0 }}>
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, x: 24, filter: "blur(8px)" }} animate={{ opacity: 1, x: 0, filter: "blur(0px)" }} exit={{ opacity: 0, x: -24, filter: "blur(8px)" }} transition={{ duration: 0.28 }}>
              {!st ? <Panel>Ładowanie…</Panel> : tab === "status" ? <StatusTab st={st} /> : tab === "net" ? <NetTab st={st} /> : tab === "devices" ? <DevicesTab st={st} /> : tab === "settings" ? <SettingsTab st={st} /> : <ThemesTab />}
            </motion.div>
          </AnimatePresence>
        </main>
      </motion.div>
    </div>
  );
}

type S = NonNullable<ReturnType<typeof useServerState>>;

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl p-4" style={{ background: "rgba(0,0,0,.25)", border: "1px solid var(--border)" }}>
      <div className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: "var(--muted)" }}>{label}</div>
      <div className="mt-1 text-2xl font-extrabold" style={{ textShadow: "0 0 18px var(--glow)" }}>{value}</div>
      {sub && <div className="text-xs" style={{ color: "var(--muted)" }}>{sub}</div>}
    </div>
  );
}

function ClientRow({ c }: { c: Client }) {
  return (
    <motion.div layout initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="flex items-center gap-4 rounded-2xl p-4" style={{ background: "rgba(0,0,0,.25)", border: "1px solid var(--border)" }}>
      <div className="relative flex h-12 w-12 items-center justify-center rounded-2xl text-xl" style={{ background: "linear-gradient(135deg,var(--accent),var(--accent2))", color: "#120a24" }}>
        ▯<span className="absolute -right-1 -top-1"><Dot state="online" /></span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate font-bold">{c.name}</div>
        <div className="text-xs" style={{ color: "var(--muted)" }}>{c.ip} · tryb: {c.mode === "idle" ? "—" : c.mode}</div>
      </div>
      <div className="text-right text-sm">
        <div className="font-bold" style={{ color: c.ping < 40 ? "#4dffb0" : c.ping < 100 ? "#ffd34d" : "#ff6a7a" }}>{c.ping || "—"} ms</div>
        <div className="text-xs" style={{ color: "var(--muted)" }}>{c.battery == null ? "bateria: —" : `bateria: ${Math.round(c.battery * 100)}%${c.charging ? " ⚡" : ""}`}</div>
      </div>
    </motion.div>
  );
}

function StatusTab({ st }: { st: S }) {
  const [reveal, setReveal] = useState(false);
  const [copied, setCopied] = useState(false);
  const s = st.settings;
  const copy = () => { navigator.clipboard?.writeText(st.address); setCopied(true); setTimeout(() => setCopied(false), 1200); };
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Panel className="xl:col-span-2">
        <Title sub="Wpisz ten adres i PIN w aplikacji Axis Pilot, jeśli automatyczne wykrywanie nie znajdzie komputera.">Połącz telefon</Title>
        <div className="grid gap-3 sm:grid-cols-3">
          <Stat label="Adres serwera" value={st.address} sub={st.bound ? `nasłuch: ${st.bound}` : st.bind_error || "start…"} />
          <div className="rounded-2xl p-4" style={{ background: "rgba(0,0,0,.25)", border: "1px solid var(--border)" }}>
            <div className="text-[10px] font-bold uppercase tracking-[0.2em]" style={{ color: "var(--muted)" }}>PIN</div>
            <div className="mt-1 text-2xl font-extrabold tracking-[0.4em]" style={{ textShadow: "0 0 18px var(--glow)" }}>{reveal ? s.pin : "••••"}</div>
            <button className="text-xs underline cursor-pointer" style={{ color: "var(--muted)" }} onClick={() => setReveal(!reveal)}>{reveal ? "ukryj" : "pokaż"}</button>
          </div>
          <Stat label="Połączone" value={String(st.clients.length)} sub={`zapamiętane telefony: ${st.devices.length}`} />
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <button className="btn" onClick={copy}>{copied ? "✓ Skopiowano" : "Kopiuj adres"}</button>
          <button className="btn btn-ghost" onClick={() => recenter()}>⊕ Wyśrodkuj kursor (środek żyroskopu)</button>
        </div>
        {st.bind_error && <div className="mt-3 rounded-xl p-3 text-sm" style={{ background: "rgba(255,80,100,.18)", border: "1px solid rgba(255,100,120,.5)" }}>Nie można uruchomić serwera: {st.bind_error}. Zmień port w zakładce Sieć.</div>}
      </Panel>
      <Panel delay={0.08} className="xl:col-span-2">
        <Title sub="Ping, bateria i tryb pracy aktywnych telefonów">Aktywne urządzenia</Title>
        <div className="flex flex-col gap-3">
          <AnimatePresence>{st.clients.map((c) => <ClientRow key={c.id} c={c} />)}</AnimatePresence>
          {st.clients.length === 0 && <div className="py-6 text-center text-sm" style={{ color: "var(--muted)" }}>Brak połączonych telefonów. Uruchom Axis Pilot w tej samej sieci – zapamiętane telefony połączą się same.</div>}
        </div>
      </Panel>
      <Panel delay={0.16}>
        <Title>Szybka czułość</Title>
        <Slider label="Czułość kursora" value={s.sensitivity} min={0.2} max={4} step={0.05} onChange={(v) => patchSettings({ sensitivity: v })} fmt={(v) => `${v.toFixed(2)}×`} />
        <Slider label="Strefa martwa żyroskopu" value={s.deadzone} min={0} max={1} step={0.01} onChange={(v) => patchSettings({ deadzone: v })} fmt={(v) => `${Math.round(v * 100)}%`} />
      </Panel>
      <Panel delay={0.22}>
        <Title>Aktywny motyw</Title>
        <ThemePicker compact />
      </Panel>
    </div>
  );
}

const KIND: Record<string, string> = { wifi: "Wi‑Fi", ethernet: "Ethernet", other: "Inna karta" };
const KICON: Record<string, string> = { wifi: "◠", ethernet: "▤", other: "◇" };

function NetTab({ st }: { st: S }) {
  const s = st.settings;
  const [port, setPort] = useState(String(s.port));
  const [err, setErr] = useState("");
  const [pub, setPub] = useState("");
  const [busy, setBusy] = useState(false);
  const modes = [
    { id: "lan", name: "LAN (wybrana karta)", desc: "Nasłuch tylko na wybranym interfejsie – najbezpieczniej." },
    { id: "local", name: "Sieć lokalna (wszystkie karty)", desc: "Nasłuch na wszystkich interfejsach (0.0.0.0)." },
    { id: "remote", name: "Zdalnie przez internet", desc: "Wszystkie karty + publiczny adres; wymaga przekierowania portu na routerze i silnego PIN‑u." },
  ] as const;
  const apply = async () => {
    try { setErr(""); await patchSettings({ port: parseInt(port, 10) }); } catch (e: any) { setErr(String(e)); }
  };
  const lookup = async () => { setBusy(true); try { setPub(await publicIp()); } catch (e: any) { setPub("błąd: " + e); } setBusy(false); };
  const activeIp = s.iface || st.address.split(":")[0];
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Panel className="xl:col-span-2">
        <Title sub="Wybierz kartę sieciową, przez którą telefony mają się łączyć.">Interfejs sieciowy</Title>
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          <IfaceCard active={!s.iface} onClick={() => patchSettings({ iface: "" })} icon="✦" title="Automatycznie" sub={`aktualnie ${st.address.split(":")[0]}`} />
          {st.interfaces.map((i) => (
            <IfaceCard key={i.ip + i.name} active={s.iface === i.ip} onClick={() => patchSettings({ iface: i.ip })} icon={KICON[i.kind]} title={`${KIND[i.kind]} · ${i.name}`} sub={i.ip} />
          ))}
        </div>
        {st.interfaces.length === 0 && <div className="mt-3 text-sm" style={{ color: "var(--muted)" }}>Nie wykryto aktywnych kart sieciowych IPv4.</div>}
      </Panel>
      <Panel delay={0.08}>
        <Title>Tryb połączenia</Title>
        <div className="flex flex-col gap-2.5">
          {modes.map((m) => (
            <button key={m.id} onClick={() => patchSettings({ mode: m.id })} className="rounded-2xl p-3.5 text-left cursor-pointer transition" style={{ background: s.mode === m.id ? "color-mix(in srgb, var(--accent) 22%, transparent)" : "rgba(0,0,0,.22)", border: `1px solid ${s.mode === m.id ? "var(--accent)" : "var(--border)"}`, boxShadow: s.mode === m.id ? "0 0 22px -6px var(--glow)" : "none" }}>
              <div className="text-sm font-bold">{m.name}</div>
              <div className="text-xs" style={{ color: "var(--muted)" }}>{m.desc}</div>
            </button>
          ))}
        </div>
        {s.mode === "remote" && (
          <div className="mt-3 rounded-2xl p-3 text-sm" style={{ background: "rgba(0,0,0,.25)", border: "1px solid var(--border)" }}>
            <button className="btn btn-ghost" disabled={busy} onClick={lookup}>{busy ? "Sprawdzam…" : "Pokaż mój publiczny IP"}</button>
            {pub && <div className="mt-2 font-bold">{pub}:{s.port}</div>}
            <div className="mt-2 text-xs" style={{ color: "var(--muted)" }}>Przekieruj na routerze port TCP {s.port} → {activeIp}. Telefon wpisuje publiczny IP, port i PIN.</div>
          </div>
        )}
      </Panel>
      <Panel delay={0.16}>
        <Title>Adres i port</Title>
        <div className="grid grid-cols-2 gap-3">
          <Stat label="Lokalny IP" value={st.address.split(":")[0]} />
          <Stat label="Port" value={String(s.port)} />
        </div>
        <div className="mt-3 flex items-center gap-2 text-sm"><Dot state={st.bound ? "online" : "off"} /> {st.bound ? `Nasłuchuje na ${st.bound}` : "Serwer nie nasłuchuje"}</div>
        <div className="mt-4 flex gap-2">
          <input className="input" value={port} onChange={(e) => setPort(e.target.value.replace(/\D/g, ""))} inputMode="numeric" />
          <button className="btn" onClick={apply}>Zastosuj</button>
        </div>
        {(err || st.bind_error) && <div className="mt-2 text-sm" style={{ color: "#ff8a98" }}>{err || st.bind_error}</div>}
      </Panel>
    </div>
  );
}

function IfaceCard({ active, onClick, icon, title, sub }: { active: boolean; onClick: () => void; icon: string; title: string; sub: string }) {
  return (
    <motion.button whileTap={{ scale: 0.97 }} whileHover={{ y: -2 }} onClick={onClick} className="flex items-center gap-3 rounded-2xl p-3.5 text-left cursor-pointer" style={{ background: active ? "color-mix(in srgb, var(--accent) 22%, transparent)" : "rgba(0,0,0,.22)", border: `1px solid ${active ? "var(--accent)" : "var(--border)"}`, boxShadow: active ? "0 0 22px -6px var(--glow)" : "none" }}>
      <span className="flex h-10 w-10 items-center justify-center rounded-xl text-lg" style={{ background: "linear-gradient(135deg,var(--accent),var(--accent2))", color: "#120a24" }}>{icon}</span>
      <span className="min-w-0"><span className="block truncate text-sm font-bold">{title}</span><span className="block text-xs" style={{ color: "var(--muted)" }}>{sub}</span></span>
    </motion.button>
  );
}

function DevicesTab({ st }: { st: S }) {
  const ago = (t: number) => { const d = Math.max(0, Date.now() / 1000 - t); return d < 90 ? "przed chwilą" : d < 5400 ? `${Math.round(d / 60)} min temu` : d < 129600 ? `${Math.round(d / 3600)} godz. temu` : `${Math.round(d / 86400)} dni temu`; };
  return (
    <Panel>
      <Title sub="Zapamiętane telefony łączą się same po uruchomieniu aplikacji – bez ponownego wpisywania PIN‑u.">Zapamiętane telefony</Title>
      <div className="flex flex-col gap-3">
        <AnimatePresence>
          {st.devices.map((d) => (
            <motion.div key={d.id} layout initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 40 }} className="flex items-center gap-4 rounded-2xl p-4" style={{ background: "rgba(0,0,0,.25)", border: "1px solid var(--border)" }}>
              <Dot state={d.online ? "online" : "off"} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-bold">{d.name}</div>
                <div className="text-xs" style={{ color: "var(--muted)" }}>{d.last_ip} · {d.online ? "połączony" : `ostatnio: ${ago(d.last_seen)}`}</div>
              </div>
              <button className="btn btn-ghost text-sm" onClick={() => forgetDevice(d.id)}>Zapomnij</button>
            </motion.div>
          ))}
        </AnimatePresence>
        {st.devices.length === 0 && <div className="py-8 text-center text-sm" style={{ color: "var(--muted)" }}>Brak zapamiętanych telefonów. Sparuj pierwszy PIN‑em.</div>}
      </div>
    </Panel>
  );
}

function SettingsTab({ st }: { st: S }) {
  const s = st.settings;
  const [pin, setPin] = useState(s.pin);
  const [msg, setMsg] = useState("");
  const ref = useRef(s.pin);
  useEffect(() => { if (ref.current !== s.pin) { ref.current = s.pin; setPin(s.pin); } }, [s.pin]);
  const save = async () => { try { await patchSettings({ pin }); setMsg("PIN zapisany ✓"); } catch (e: any) { setMsg(String(e)); } setTimeout(() => setMsg(""), 2500); };
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Panel>
        <Title>Sterowanie</Title>
        <Slider label="Czułość" value={s.sensitivity} min={0.2} max={4} step={0.05} onChange={(v) => patchSettings({ sensitivity: v })} fmt={(v) => `${v.toFixed(2)}×`} />
        <Slider label="Strefa martwa żyroskopu" value={s.deadzone} min={0} max={1} step={0.01} onChange={(v) => patchSettings({ deadzone: v })} fmt={(v) => `${Math.round(v * 100)}%`} />
        <Toggle on={s.overlay} onChange={(v) => patchSettings({ overlay: v })} label="Celownik środka żyroskopu" hint="Przezroczysty overlay na monitorze podczas trybu Gyro" />
      </Panel>
      <Panel delay={0.08}>
        <Title>Bezpieczeństwo</Title>
        <div className="text-sm font-semibold">PIN parowania (4–8 cyfr)</div>
        <div className="mt-2 flex gap-2">
          <input className="input tracking-[0.3em]" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))} inputMode="numeric" />
          <button className="btn" onClick={save}>Zapisz</button>
        </div>
        {msg && <div className="mt-2 text-sm" style={{ color: "var(--accent)" }}>{msg}</div>}
        <div className="mt-2 text-xs" style={{ color: "var(--muted)" }}>Po 5 błędnych próbach adres IP jest blokowany na 60 s.</div>
      </Panel>
      <Panel delay={0.16} className="xl:col-span-2">
        <Title>Aplikacja</Title>
        <Toggle on={s.start_minimized} onChange={(v) => patchSettings({ start_minimized: v })} label="Start zminimalizowany" hint="Axis uruchamia się na pasku zadań" />
        <Toggle on={s.close_to_tray} onChange={(v) => patchSettings({ close_to_tray: v })} label="Zamknięcie okna → tray" hint="Krzyżyk chowa aplikację do zasobnika zamiast ją zamykać" />
        <Toggle on={s.autostart} onChange={(v) => patchSettings({ autostart: v })} label="Uruchamiaj z systemem" hint="Telefony łączą się same zaraz po starcie komputera" />
      </Panel>
    </div>
  );
}

function ThemesTab() {
  return (
    <Panel>
      <Title sub="Zmiana motywu działa natychmiast na komputerze i na telefonie – i jest zapamiętywana.">Motywy</Title>
      <ThemePicker />
    </Panel>
  );
}
