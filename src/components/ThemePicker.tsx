import { motion } from "framer-motion";
import { THEMES, art } from "../themes";
import { setTheme, useTheme } from "../themeStore";

/** Siatka kart motywów – używana na PC i na telefonie. */
export default function ThemePicker({ compact = false }: { compact?: boolean }) {
  const active = useTheme();
  return (
    <div className={compact ? "grid grid-cols-2 gap-3" : "grid grid-cols-2 xl:grid-cols-3 gap-4"}>
      {THEMES.map((t, i) => {
        const on = t.id === active;
        return (
          <motion.button key={t.id} onClick={() => setTheme(t.id)} whileTap={{ scale: 0.95 }} whileHover={{ y: -4 }}
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="glass relative overflow-hidden p-4 text-left cursor-pointer"
            style={{ borderColor: on ? t.swatch[0] : undefined, boxShadow: on ? `0 0 30px -4px ${t.swatch[0]}, inset 0 1px 0 rgba(255,255,255,.2)` : undefined }}>
            <div className="absolute inset-0 opacity-70" style={{ background: `linear-gradient(135deg, ${t.swatch[0]}33, transparent 60%, ${t.swatch[1]}33)` }} />
            <img src={art(t.id, "emblem")} alt="" className="absolute -right-4 -bottom-4 w-24 h-24 opacity-70" draggable={false} />
            <div className="relative">
              <div className="flex gap-1.5 mb-3">
                {t.swatch.map((c) => <span key={c} className="w-5 h-5 rounded-full border border-white/40" style={{ background: c, boxShadow: `0 0 10px ${c}` }} />)}
              </div>
              <div className="font-bold text-[15px]">{t.name}</div>
              {!compact && <div className="text-xs mt-1" style={{ color: "var(--muted)" }}>{t.tagline}</div>}
              {on && <div className="mt-2 inline-block text-[10px] font-bold tracking-widest px-2 py-0.5 rounded-full" style={{ background: t.swatch[0], color: "#120a24" }}>AKTYWNY</div>}
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}
