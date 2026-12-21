import { motion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { link, useLink } from "./link";
import { tick } from "./haptics";
import { Slider } from "../components/ui";

const PX_PER_DEG = 16;
const LS = "axis.gyro";
const load = () => { try { return JSON.parse(localStorage.getItem(LS) || "{}"); } catch { return {}; } };

export default function Gyro() {
  const L = useLink();
  const saved = load();
  const [perm, setPerm] = useState<"unknown" | "granted" | "denied" | "unsupported">("unknown");
  const [flat, setFlat] = useState<boolean>(saved.flat ?? true);
  const [invX, setInvX] = useState<boolean>(saved.invX ?? false);
  const [invY, setInvY] = useState<boolean>(saved.invY ?? false);
  const [clutch, setClutch] = useState<boolean>(saved.clutch ?? true); // przytrzymaj, aby ruszać
  const [smooth, setSmooth] = useState<number>(saved.smooth ?? 0.45);
  const [held, setHeld] = useState(false);
  const [dot, setDot] = useState({ x: 0, y: 0 });
  const cfg = useRef({ flat, invX, invY, clutch, smooth, dead: L.dead, active: false });
  const acc = useRef({ x: 0, y: 0, fx: 0, fy: 0 });
  const last = useRef(0);

  useEffect(() => { cfg.current = { ...cfg.current, flat, invX, invY, clutch, smooth, dead: L.dead }; localStorage.setItem(LS, JSON.stringify({ flat, invX, invY, clutch, smooth })); }, [flat, invX, invY, clutch, smooth, L.dead]);
  useEffect(() => { cfg.current.active = !clutch || held; }, [clutch, held]);
  useEffect(() => { link.setMode("gyro"); return () => link.setMode("idle"); }, []);

  const request = useCallback(async () => {
    const DM: any = (window as any).DeviceMotionEvent;
    if (!DM) return setPerm("unsupported");
    try {
      if (typeof DM.requestPermission === "function") setPerm((await DM.requestPermission()) === "granted" ? "granted" : "denied");
      else setPerm("granted");
    } catch { setPerm("denied"); }
  }, []);

  useEffect(() => {
    if (perm !== "granted") return;
    const onMotion = (e: DeviceMotionEvent) => {
      const r = e.rotationRate; if (!r) return;
      const now = performance.now(); const dt = Math.min(0.05, last.current ? (now - last.current) / 1000 : 0.016); last.current = now;
      const c = cfg.current;
      let yaw = c.flat ? (r.alpha ?? 0) : (r.gamma ?? 0);
      let pitch = r.beta ?? 0;
      yaw = -yaw; pitch = -pitch;
      if (c.invX) yaw = -yaw; if (c.invY) pitch = -pitch;
      const dz = c.dead * 14; // deg/s
      yaw = Math.abs(yaw) < dz ? 0 : yaw - Math.sign(yaw) * dz;
      pitch = Math.abs(pitch) < dz ? 0 : pitch - Math.sign(pitch) * dz;
      const a = 1 - c.smooth * 0.85;
      acc.current.fx += (yaw - acc.current.fx) * a;
      acc.current.fy += (pitch - acc.current.fy) * a;
      if (!c.active) return;
      acc.current.x += acc.current.fx * dt * PX_PER_DEG;
      acc.current.y += acc.current.fy * dt * PX_PER_DEG;
    };
    window.addEventListener("devicemotion", onMotion);
    // wysyłka ≤ 60 Hz, scalone delty
    const iv = window.setInterval(() => {
      const { x, y } = acc.current;
      if (Math.abs(x) > 0.05 || Math.abs(y) > 0.05) {
        link.send({ t: "gy", dx: +x.toFixed(2), dy: +y.toFixed(2) });
        setDot({ x: Math.max(-1, Math.min(1, x / 6)), y: Math.max(-1, Math.min(1, y / 6)) });
        acc.current.x = 0; acc.current.y = 0;
      } else setDot((d) => (d.x || d.y ? { x: 0, y: 0 } : d));
    }, 16);
    return () => { window.removeEventListener("devicemotion", onMotion); clearInterval(iv); };
  }, [perm]);

  const btn = (b: "l" | "r", d: boolean) => { link.send({ t: "mb", b, d }); if (d) tick("light"); };
  const recenter = () => { link.send({ t: "rc" }); tick("medium"); acc.current = { x: 0, y: 0, fx: 0, fy: 0 }; };

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-4 pb-4">
      {/* celownik */}
      <div className="glass relative flex flex-1 min-h-[240px] items-center justify-center overflow-hidden" style={{ borderRadius: 30 }}>
        <svg className="absolute inset-0 h-full w-full opacity-40" aria-hidden><defs><pattern id="gp" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0V32" fill="none" stroke="var(--accent)" strokeWidth=".5" opacity=".5" /></pattern></defs><rect width="100%" height="100%" fill="url(#gp)" /></svg>
        <motion.div className="absolute rounded-full border-2" style={{ width: 210, height: 210, borderColor: "var(--accent)", boxShadow: "0 0 40px -6px var(--glow), inset 0 0 40px -10px var(--glow)" }} animate={{ scale: held || !clutch ? [1, 1.04, 1] : 1, opacity: perm === "granted" ? 1 : 0.5 }} transition={{ duration: 1.6, repeat: Infinity }} />
        <div className="absolute rounded-full border" style={{ width: 120, height: 120, borderColor: "var(--border)" }} />
        <div className="absolute h-px w-[260px]" style={{ background: "linear-gradient(90deg,transparent,var(--accent),transparent)" }} />
        <div className="absolute h-[260px] w-px" style={{ background: "linear-gradient(180deg,transparent,var(--accent),transparent)" }} />
        <motion.div className="absolute h-6 w-6 rounded-full" style={{ background: "radial-gradient(circle at 35% 35%,#fff,var(--accent))", boxShadow: "0 0 22px var(--glow)" }} animate={{ x: dot.x * 90, y: dot.y * 90 }} transition={{ type: "spring", stiffness: 300, damping: 22 }} />
        {perm !== "granted" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/45 p-6 text-center backdrop-blur-sm">
            <div className="text-lg font-bold">{perm === "unsupported" ? "Brak żyroskopu w tym urządzeniu" : perm === "denied" ? "Odmówiono dostępu do ruchu" : "Włącz żyroskop"}</div>
            <div className="text-sm" style={{ color: "var(--muted)" }}>{perm === "denied" ? "Zezwól w Ustawienia → Axis → Ruch i orientacja, po czym spróbuj ponownie." : "Telefon będzie poruszał kursorem na komputerze."}</div>
            {perm !== "unsupported" && <button className="btn" onClick={request}>Włącz żyroskop</button>}
          </div>
        )}
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] gap-3" style={{ height: 76 }}>
        <PadBtn label="LPM" onDown={() => btn("l", true)} onUp={() => btn("l", false)} />
        <button className="glass flex w-20 flex-col items-center justify-center text-xs font-bold cursor-pointer active:scale-95 transition" onClick={recenter}><span className="text-2xl" style={{ color: "var(--accent)" }}>⊕</span>Środek</button>
        <PadBtn label="PPM" onDown={() => btn("r", true)} onUp={() => btn("r", false)} />
      </div>
      {clutch && (
        <div className="touch-none select-none">
          <PadBtn big label={held ? "Ruszasz kursorem…" : "Przytrzymaj, aby ruszać"} onDown={() => { setHeld(true); tick("medium"); }} onUp={() => setHeld(false)} active={held} />
        </div>
      )}

      <div className="glass p-4">
        <Slider label="Czułość (synchr. z PC)" value={L.sens} min={0.2} max={4} step={0.05} onChange={(v) => link.send({ t: "cfg", sens: v })} fmt={(v) => `${v.toFixed(2)}×`} />
        <Slider label="Strefa martwa" value={L.dead} min={0} max={1} step={0.01} onChange={(v) => link.send({ t: "cfg", dead: v })} fmt={(v) => `${Math.round(v * 100)}%`} />
        <Slider label="Tłumienie drgań" value={smooth} min={0} max={1} step={0.01} onChange={setSmooth} fmt={(v) => `${Math.round(v * 100)}%`} />
        <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
          <Chip on={flat} onClick={() => setFlat(!flat)} label={flat ? "Pilot (płasko)" : "Pionowo"} />
          <Chip on={clutch} onClick={() => setClutch(!clutch)} label={clutch ? "Przytrzymaj = ruch" : "Zawsze aktywny"} />
          <Chip on={invX} onClick={() => setInvX(!invX)} label="Odwróć oś X" />
          <Chip on={invY} onClick={() => setInvY(!invY)} label="Odwróć oś Y" />
        </div>
      </div>
    </div>
  );
}

function Chip({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return <button onClick={onClick} className="rounded-xl px-3 py-2 font-semibold cursor-pointer transition" style={{ background: on ? "color-mix(in srgb, var(--accent) 28%, transparent)" : "rgba(0,0,0,.28)", border: `1px solid ${on ? "var(--accent)" : "var(--border)"}` }}>{label}</button>;
}

export function PadBtn({ label, onDown, onUp, big, active }: { label: string; onDown: () => void; onUp: () => void; big?: boolean; active?: boolean }) {
  const [p, setP] = useState(false);
  const on = p || active;
  return (
    <button className={`key ${on ? "pressed" : ""} ${big ? "!h-16 w-full text-base" : "text-lg"}`} style={{ borderRadius: 22, touchAction: "none" }}
      onPointerDown={(e) => { (e.target as Element).setPointerCapture?.(e.pointerId); setP(true); onDown(); }}
      onPointerUp={() => { setP(false); onUp(); }} onPointerCancel={() => { setP(false); onUp(); }}>{label}</button>
  );
}
