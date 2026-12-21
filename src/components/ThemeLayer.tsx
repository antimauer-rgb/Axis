import { AnimatePresence, motion } from "framer-motion";
import { useTheme } from "../themeStore";
import { art } from "../themes";

/** Tło aplikacji: grafika z załącznika + przyciemnienie + poświaty i grafiki SVG aktywnego motywu. */
export default function ThemeLayer() {
  const id = useTheme();
  return (
    <div className="fixed inset-0 -z-10 overflow-hidden" aria-hidden>
      <div className="absolute inset-0 bg-center bg-cover scale-110" style={{ backgroundImage: "url(/bg.jpg)", filter: "saturate(1.15) contrast(1.05)" }} />
      {/* kolorystyka motywu */}
      <div className="absolute inset-0" style={{ background: "linear-gradient(160deg, color-mix(in srgb, var(--tint-a) 55%, transparent), transparent 55%), linear-gradient(20deg, color-mix(in srgb, var(--tint-b) 40%, transparent), transparent 60%)", mixBlendMode: "color" as any }} />
      <div className="absolute inset-0" style={{ background: "radial-gradient(120% 90% at 50% 100%, color-mix(in srgb, var(--tint-b) 35%, transparent), transparent 60%), radial-gradient(80% 60% at 85% 0%, color-mix(in srgb, var(--tint-c) 28%, transparent), transparent 60%)" }} />
      <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, var(--dim), color-mix(in srgb, var(--dim) 55%, transparent) 45%, var(--dim))" }} />
      {/* mgły */}
      <div className="mist" style={{ width: "46vw", height: "46vw", left: "-12vw", top: "8vh", background: "var(--tint-a)" }} />
      <div className="mist" style={{ width: "40vw", height: "40vw", right: "-10vw", bottom: "-8vh", background: "var(--tint-b)", animationDelay: "-6s" }} />
      <div className="mist" style={{ width: "30vw", height: "30vw", right: "20vw", top: "-10vh", background: "var(--tint-c)", opacity: 0.28, animationDelay: "-11s" }} />
      {/* grafiki motywu */}
      <AnimatePresence>
        <motion.div key={id + "p"} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 0.5 }} exit={{ opacity: 0 }} transition={{ duration: 0.9 }}
          style={{ backgroundImage: `url(${art(id, "pattern")})`, backgroundSize: "240px 240px", mixBlendMode: "screen" }} />
      </AnimatePresence>
      <AnimatePresence>
        <motion.img key={id + "e"} src={art(id, "emblem")} alt="" className="absolute glitch" draggable={false}
          style={{ width: "min(46vmin, 420px)", right: "4vmin", bottom: "6vmin", filter: "drop-shadow(0 0 30px var(--glow))" }}
          initial={{ opacity: 0, scale: 0.8, rotate: -12 }} animate={{ opacity: 0.22, scale: 1, rotate: 0 }} exit={{ opacity: 0, scale: 1.15 }} transition={{ duration: 1 }} />
      </AnimatePresence>
      <AnimatePresence>
        <motion.img key={id + "x"} src={art(id, "extra")} alt="" className="absolute spin-slow" draggable={false}
          style={{ width: "min(60vmin, 560px)", left: "-8vmin", top: "-10vmin", filter: "drop-shadow(0 0 24px var(--glow))" }}
          initial={{ opacity: 0 }} animate={{ opacity: 0.14 }} exit={{ opacity: 0 }} transition={{ duration: 1.2 }} />
      </AnimatePresence>
      <div className="absolute inset-0 pointer-events-none" style={{ boxShadow: "inset 0 0 160px rgba(0,0,0,.55)" }} />
    </div>
  );
}
