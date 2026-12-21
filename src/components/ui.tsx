import { motion } from "framer-motion";
import { ReactNode } from "react";

export function Panel({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div className={`glass p-5 ${className}`} initial={{ opacity: 0, y: 18, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 220, damping: 24, delay }}>
      {children}
    </motion.div>
  );
}

export function Toggle({ on, onChange, label, hint }: { on: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button className="flex w-full items-center justify-between gap-4 py-2 text-left cursor-pointer" onClick={() => onChange(!on)}>
      <span>
        <span className="block font-semibold text-sm">{label}</span>
        {hint && <span className="block text-xs" style={{ color: "var(--muted)" }}>{hint}</span>}
      </span>
      <span className="relative h-7 w-12 shrink-0 rounded-full border" style={{ borderColor: "var(--border)", background: on ? "linear-gradient(90deg,var(--accent),var(--accent2))" : "rgba(0,0,0,.35)", boxShadow: on ? "0 0 16px var(--glow)" : "none", transition: "all .3s" }}>
        <motion.span className="absolute top-0.5 h-[22px] w-[22px] rounded-full bg-white shadow" animate={{ left: on ? 24 : 2 }} transition={{ type: "spring", stiffness: 500, damping: 30 }} />
      </span>
    </button>
  );
}

export function Slider({ label, value, min, max, step, onChange, fmt }: { label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; fmt?: (v: number) => string }) {
  return (
    <div className="py-2">
      <div className="mb-2 flex items-center justify-between text-sm">
        <span className="font-semibold">{label}</span>
        <span className="rounded-md px-2 py-0.5 text-xs font-bold" style={{ background: "rgba(0,0,0,.3)", color: "var(--accent)" }}>{fmt ? fmt(value) : value.toFixed(2)}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} />
    </div>
  );
}

export function Dot({ state }: { state: "online" | "off" | "wait" }) {
  return <span className={`inline-block h-2.5 w-2.5 rounded-full ${state === "online" ? "dot-online" : state === "wait" ? "dot-wait" : "dot-off"}`} />;
}

export function Title({ children, sub }: { children: ReactNode; sub?: string }) {
  return (
    <div className="mb-4">
      <h2 className="text-xl font-extrabold tracking-tight">{children}</h2>
      {sub && <p className="text-xs mt-0.5" style={{ color: "var(--muted)" }}>{sub}</p>}
    </div>
  );
}
