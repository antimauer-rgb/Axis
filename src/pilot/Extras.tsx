import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { link } from "./link";
import { tick } from "./haptics";

function Btn({ label, sub, onTap, hold, big, wide }: { label: string; sub?: string; onTap: () => void; hold?: boolean; big?: boolean; wide?: boolean }) {
  const [p, setP] = useState(false);
  const iv = useRef<number | null>(null);
  const stop = () => { setP(false); if (iv.current) { clearInterval(iv.current); iv.current = null; } };
  return (
    <button className={`key flex-col ${p ? "pressed" : ""}`} style={{ borderRadius: 22, minHeight: big ? 110 : 72, gridColumn: wide ? "span 2" : undefined, fontSize: big ? 38 : 17 }}
      onPointerDown={() => { setP(true); tick("light"); onTap(); if (hold) iv.current = window.setInterval(onTap, 120); }} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}>
      <span>{label}</span>
      {sub && <span className="mt-0.5 text-[10px] font-semibold opacity-70">{sub}</span>}
    </button>
  );
}
const kt = (k: string) => () => link.send({ t: "kt", k });
const kc = (...keys: string[]) => () => link.send({ t: "kc", keys });

export function Presenter() {
  useEffect(() => { link.setMode("presenter"); return () => link.setMode("idle"); }, []);
  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto px-4 pb-4">
      <div className="grid grid-cols-2 gap-3">
        <Btn big label="◀" sub="Poprzedni slajd" onTap={kt("left")} />
        <Btn big label="▶" sub="Następny slajd" onTap={kt("right")} />
        <Btn label="▶ Start" sub="F5 – od początku" onTap={kt("f5")} />
        <Btn label="▶ Od bieżącego" sub="Shift + F5" onTap={kc("shift", "f5")} />
        <Btn label="■ Zakończ" sub="Esc" onTap={kt("esc")} />
        <Btn label="Czarny ekran" sub="B" onTap={kt("b")} />
        <Btn label="Biały ekran" sub="W" onTap={kt("w")} />
        <Btn label="Wskaźnik" sub="Ctrl + P" onTap={kc("ctrl", "p")} />
      </div>
      <div className="mt-1 text-xs font-bold uppercase tracking-[0.25em]" style={{ color: "var(--muted)" }}>Skróty systemowe</div>
      <div className="grid grid-cols-2 gap-3">
        <Btn label="Alt + Tab" onTap={kc("alt", "tab")} />
        <Btn label="Pulpit" sub="Win + D" onTap={kc("meta", "d")} />
        <Btn label="Zadania" sub="Win + Tab" onTap={kc("meta", "tab")} />
        <Btn label="Zamknij okno" sub="Alt + F4" onTap={kc("alt", "f4")} />
        <Btn label="Kopiuj" sub="Ctrl + C" onTap={kc("ctrl", "c")} />
        <Btn label="Wklej" sub="Ctrl + V" onTap={kc("ctrl", "v")} />
        <Btn label="Pełny ekran" sub="F11" onTap={kt("f11")} />
        <Btn label="Zrzut ekranu" sub="Win + Shift + S" onTap={kc("meta", "shift", "s")} />
      </div>
    </div>
  );
}

export function Media() {
  useEffect(() => { link.setMode("media"); return () => link.setMode("idle"); }, []);
  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto px-4 pb-4">
      <motion.div className="glass flex items-center justify-center py-8" style={{ borderRadius: 30 }} animate={{ boxShadow: ["0 0 30px -10px var(--glow)", "0 0 50px -4px var(--glow)", "0 0 30px -10px var(--glow)"] }} transition={{ duration: 3, repeat: Infinity }}>
        <span className="text-6xl" style={{ color: "var(--accent)", textShadow: "0 0 30px var(--glow)" }}>♫</span>
      </motion.div>
      <div className="grid grid-cols-3 gap-3">
        <Btn big label="⏮" sub="Poprzedni" onTap={kt("prev")} />
        <Btn big label="⏯" sub="Odtwarzaj / pauza" onTap={kt("playpause")} />
        <Btn big label="⏭" sub="Następny" onTap={kt("next")} />
        <Btn label="🔉" sub="Ciszej" hold onTap={kt("voldown")} />
        <Btn label="🔇" sub="Wycisz" onTap={kt("mute")} />
        <Btn label="🔊" sub="Głośniej" hold onTap={kt("volup")} />
      </div>
    </div>
  );
}
