import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { link } from "./link";
import { tick } from "./haptics";
import { PadBtn } from "./Gyro";

const GAIN = 1.7;

export default function Touchpad() {
  const pad = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [ripples, setRipples] = useState<{ id: number; x: number; y: number }[]>([]);
  useEffect(() => { link.setMode("touchpad"); return () => link.setMode("idle"); }, []);

  useEffect(() => {
    const el = pad.current!;
    let start = 0, moved = false, maxT = 0, lastTap = 0, dragging = false;
    let last: { x: number; y: number }[] = [];
    const pts = (e: TouchEvent) => Array.from(e.touches).map((t) => ({ x: t.clientX, y: t.clientY }));
    const ripple = (x: number, y: number) => {
      const r = el.getBoundingClientRect(); const id = Math.random();
      setRipples((a) => [...a, { id, x: x - r.left, y: y - r.top }]);
      setTimeout(() => setRipples((a) => a.filter((q) => q.id !== id)), 700);
    };
    const ts = (e: TouchEvent) => {
      e.preventDefault();
      const p = pts(e);
      if (e.touches.length === 1) {
        start = performance.now(); moved = false; maxT = 1;
        if (start - lastTap < 300) { dragging = true; link.send({ t: "mb", b: "l", d: true }); tick("medium"); }
        ripple(p[0].x, p[0].y);
      }
      maxT = Math.max(maxT, e.touches.length);
      last = p;
    };
    const tm = (e: TouchEvent) => {
      e.preventDefault();
      const p = pts(e);
      if (p.length === 1 && last.length >= 1) {
        const dx = p[0].x - last[0].x, dy = p[0].y - last[0].y;
        if (Math.abs(dx) + Math.abs(dy) > 1.2) moved = true;
        link.send({ t: "mm", dx: +(dx * GAIN).toFixed(1), dy: +(dy * GAIN).toFixed(1) });
      } else if (p.length >= 2 && last.length >= 2) {
        const dy = (p[0].y + p[1].y) / 2 - (last[0].y + last[1].y) / 2;
        const dx = (p[0].x + p[1].x) / 2 - (last[0].x + last[1].x) / 2;
        if (Math.abs(dx) + Math.abs(dy) > 1.2) moved = true;
        link.send({ t: "sc", dx: +(dx / 7).toFixed(2), dy: +(-dy / 5).toFixed(2) });
      }
      last = p;
    };
    const te = (e: TouchEvent) => {
      e.preventDefault();
      if (e.touches.length > 0) { last = pts(e); return; }
      const dur = performance.now() - start;
      if (dragging) { link.send({ t: "mb", b: "l", d: false }); dragging = false; lastTap = 0; return; }
      if (!moved && dur < 260) {
        if (maxT >= 2) { link.send({ t: "mb", b: "r", d: true }); link.send({ t: "mb", b: "r", d: false }); tick("medium"); lastTap = 0; }
        else { link.send({ t: "mb", b: "l", d: true }); link.send({ t: "mb", b: "l", d: false }); tick("light"); lastTap = performance.now(); }
      }
      maxT = 0; last = [];
    };
    el.addEventListener("touchstart", ts, { passive: false });
    el.addEventListener("touchmove", tm, { passive: false });
    el.addEventListener("touchend", te, { passive: false });
    el.addEventListener("touchcancel", te, { passive: false });
    return () => { el.removeEventListener("touchstart", ts); el.removeEventListener("touchmove", tm); el.removeEventListener("touchend", te); el.removeEventListener("touchcancel", te); };
  }, []);

  // kółko przewijania (pasek po prawej)
  useEffect(() => {
    const el = strip.current!; let ly = 0;
    const s = (e: TouchEvent) => { e.preventDefault(); ly = e.touches[0].clientY; };
    const m = (e: TouchEvent) => { e.preventDefault(); const y = e.touches[0].clientY; link.send({ t: "sc", dx: 0, dy: +((ly - y) / 4).toFixed(2) }); if (Math.abs(ly - y) > 14) tick("light"); if (Math.abs(ly - y) > 14) ly = y; else ly = ly; };
    el.addEventListener("touchstart", s, { passive: false }); el.addEventListener("touchmove", m, { passive: false });
    return () => { el.removeEventListener("touchstart", s); el.removeEventListener("touchmove", m); };
  }, []);

  return (
    <div className="flex h-full flex-col gap-3 px-4 pb-4">
      <div className="flex flex-1 gap-3 min-h-[240px]">
        <div ref={pad} className="glass relative flex-1 overflow-hidden touch-none" style={{ borderRadius: 30 }}>
          <svg className="absolute inset-0 h-full w-full opacity-30" aria-hidden><defs><pattern id="tp" width="26" height="26" patternUnits="userSpaceOnUse"><circle cx="1.5" cy="1.5" r="1.2" fill="var(--accent)" /></pattern></defs><rect width="100%" height="100%" fill="url(#tp)" /></svg>
          {ripples.map((r) => (
            <motion.span key={r.id} className="pointer-events-none absolute rounded-full border-2" style={{ left: r.x - 30, top: r.y - 30, width: 60, height: 60, borderColor: "var(--accent)", boxShadow: "0 0 20px var(--glow)" }} initial={{ scale: 0.3, opacity: 0.9 }} animate={{ scale: 1.8, opacity: 0 }} transition={{ duration: 0.6 }} />
          ))}
          <div className="pointer-events-none absolute inset-0 flex items-end justify-center pb-4 text-[11px] tracking-wider" style={{ color: "var(--muted)" }}>1 palec: ruch · stuknięcie: LPM · 2 palce: scroll / PPM · stuk+przeciągnij: drag</div>
        </div>
        <div ref={strip} className="glass relative w-14 touch-none overflow-hidden" style={{ borderRadius: 26 }}>
          <div className="absolute inset-y-4 left-1/2 w-1 -translate-x-1/2 rounded-full" style={{ background: "linear-gradient(180deg,transparent,var(--accent),transparent)" }} />
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-between py-4 text-lg" style={{ color: "var(--accent)" }}><span>▲</span><span className="text-[9px] font-bold tracking-widest" style={{ writingMode: "vertical-rl" }}>KÓŁKO</span><span>▼</span></div>
        </div>
      </div>
      <div className="grid grid-cols-[2fr_1fr_2fr] gap-3" style={{ height: 82 }}>
        <PadBtn label="Lewy" onDown={() => { link.send({ t: "mb", b: "l", d: true }); tick("light"); }} onUp={() => link.send({ t: "mb", b: "l", d: false })} />
        <PadBtn label="Śr." onDown={() => { link.send({ t: "mb", b: "m", d: true }); tick("light"); }} onUp={() => link.send({ t: "mb", b: "m", d: false })} />
        <PadBtn label="Prawy" onDown={() => { link.send({ t: "mb", b: "r", d: true }); tick("light"); }} onUp={() => link.send({ t: "mb", b: "r", d: false })} />
      </div>
    </div>
  );
}
