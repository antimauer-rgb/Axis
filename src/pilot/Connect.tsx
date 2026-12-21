import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { Dot, Panel } from "../components/ui";
import { link, useLink, Found } from "./link";

export default function Connect() {
  const L = useLink();
  const saved = link.saved();
  const [pin, setPin] = useState("");
  const [ip, setIp] = useState("");
  const [port, setPort] = useState("47800");
  const [pick, setPick] = useState<Found | null>(null);
  const busy = L.state === "connecting";

  return (
    <div className="safe-top safe-bottom safe-x flex h-full flex-col items-center overflow-y-auto px-5 pb-8 pt-8">
      <motion.img src="/logo-512.png" className="h-24 w-24 rounded-[26px]" style={{ boxShadow: "0 0 50px var(--glow)" }} draggable={false}
        initial={{ scale: 0.4, rotate: -15, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 160, damping: 14 }} />
      <div className="mt-4 text-3xl font-extrabold tracking-[0.35em] pl-[0.35em]">AXIS</div>
      <div className="mb-5 text-[10px] uppercase tracking-[0.35em]" style={{ color: "var(--muted)" }}>Pilot</div>

      {/* status */}
      <Panel className="w-full max-w-md">
        <div className="flex items-center gap-3">
          <motion.div className="relative flex h-12 w-12 items-center justify-center">
            {(L.state === "searching" || L.state === "connecting") && [0, 1].map((i) => (
              <motion.span key={i} className="absolute inset-0 rounded-full border-2" style={{ borderColor: "var(--accent)" }} animate={{ scale: [0.7, 1.7], opacity: [0.8, 0] }} transition={{ duration: 1.6, repeat: Infinity, delay: i * 0.8 }} />
            ))}
            <Dot state={L.state === "online" ? "online" : L.state === "denied" || L.state === "error" ? "off" : "wait"} />
          </motion.div>
          <div className="min-w-0 flex-1">
            <div className="font-bold">{L.state === "searching" ? "Szukam komputera w sieci…" : L.state === "connecting" ? `Łączenie z ${L.server?.name ?? ""}…` : L.state === "denied" ? "Odmowa dostępu" : L.state === "error" ? "Brak połączenia – ponawiam…" : "Gotowy do połączenia"}</div>
            <div className="text-xs" style={{ color: L.state === "denied" || L.state === "error" ? "#ff8a98" : "var(--muted)" }}>{L.reason || (saved.length ? "Zapamiętany komputer połączy się automatycznie" : "Uruchom Axis Server na komputerze")}</div>
          </div>
        </div>
      </Panel>

      {/* znalezione serwery */}
      <Panel className="mt-4 w-full max-w-md" delay={0.08}>
        <div className="mb-3 flex items-center justify-between">
          <div className="font-bold">Komputery w sieci</div>
          <button className="text-xs underline cursor-pointer" style={{ color: "var(--accent)" }} onClick={() => link.rescan()}>Szukaj ponownie</button>
        </div>
        <div className="flex flex-col gap-2">
          <AnimatePresence>
            {L.found.map((f) => {
              const known = saved.some((s) => s.id === f.id && s.token);
              const sel = pick?.id === f.id;
              return (
                <motion.div key={f.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                  <button className="flex w-full items-center gap-3 rounded-2xl p-3 text-left cursor-pointer" style={{ background: sel ? "color-mix(in srgb, var(--accent) 22%, transparent)" : "rgba(0,0,0,.25)", border: `1px solid ${sel ? "var(--accent)" : "var(--border)"}` }}
                    onClick={() => (known ? link.connectFound(f, "") : setPick(f))}>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl" style={{ background: "linear-gradient(135deg,var(--accent),var(--accent2))", color: "#120a24" }}>▭</span>
                    <span className="min-w-0 flex-1"><span className="block truncate font-bold">{f.name}</span><span className="block text-xs" style={{ color: "var(--muted)" }}>{f.ip}:{f.port}{known ? " · zapamiętany" : ""}</span></span>
                    <span style={{ color: "var(--accent)" }}>{known ? "Połącz →" : "PIN →"}</span>
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>
          {L.found.length === 0 && <div className="py-3 text-center text-sm" style={{ color: "var(--muted)" }}>Nic nie znaleziono. Sprawdź, czy telefon i komputer są w tej samej sieci Wi‑Fi, albo wpisz adres ręcznie.</div>}
        </div>
        <AnimatePresence>
          {pick && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
              <div className="mt-3 flex gap-2">
                <input className="input text-center tracking-[0.4em]" placeholder="PIN" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))} />
                <button className="btn" disabled={busy || pin.length < 4} onClick={() => link.connectFound(pick, pin)}>Połącz</button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Panel>

      {/* ręcznie */}
      <Panel className="mt-4 w-full max-w-md" delay={0.16}>
        <div className="mb-3 font-bold">Połącz ręcznie</div>
        <div className="flex gap-2">
          <input className="input" placeholder="Adres IP, np. 192.168.1.20" inputMode="decimal" value={ip} onChange={(e) => setIp(e.target.value.trim())} />
          <input className="input !w-24" placeholder="Port" inputMode="numeric" value={port} onChange={(e) => setPort(e.target.value.replace(/\D/g, ""))} />
        </div>
        <div className="mt-2 flex gap-2">
          <input className="input text-center tracking-[0.4em]" placeholder="PIN" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 8))} />
          <button className="btn" disabled={busy || !ip || pin.length < 4} onClick={() => link.connectManual(ip, parseInt(port || "47800", 10), pin)}>Połącz</button>
        </div>
      </Panel>
    </div>
  );
}
