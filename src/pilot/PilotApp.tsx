import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import ThemeLayer from "../components/ThemeLayer";
import Splash from "../components/Splash";
import ThemePicker from "../components/ThemePicker";
import { Dot } from "../components/ui";
import Connect from "./Connect";
import Gyro from "./Gyro";
import Keyboard from "./Keyboard";
import Touchpad from "./Touchpad";
import { Media, Presenter } from "./Extras";
import { link, useLink } from "./link";
import { select } from "./haptics";

type Tab = "gyro" | "keys" | "pad" | "pres" | "media";
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "gyro", label: "Gyro", icon: "◎" },
  { id: "keys", label: "Klawisze", icon: "⌨" },
  { id: "pad", label: "Touchpad", icon: "▭" },
  { id: "pres", label: "Prezenter", icon: "▶" },
  { id: "media", label: "Media", icon: "♫" },
];

export default function PilotApp() {
  const L = useLink();
  const [booted, setBooted] = useState(false);
  const [tab, setTab] = useState<Tab>("gyro");
  const [themes, setThemes] = useState(false);

  useEffect(() => { link.boot(); }, []);
  const online = L.state === "online";

  return (
    <div className="h-full w-full">
      <ThemeLayer />
      <AnimatePresence>{!booted && <Splash key="s" onDone={() => setBooted(true)} duration={2400} />}</AnimatePresence>
      <motion.div className="flex h-full flex-col" initial={{ opacity: 0 }} animate={{ opacity: booted ? 1 : 0 }} transition={{ duration: 0.7 }}>
        <AnimatePresence mode="wait">
          {!online ? (
            <motion.div key="connect" className="h-full" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.04, filter: "blur(10px)" }} transition={{ duration: 0.35 }}>
              <Connect />
            </motion.div>
          ) : (
            <motion.div key="main" className="flex h-full flex-col" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 200, damping: 24 }}>
              {/* pasek górny */}
              <header className="safe-top safe-x px-4 pb-3 pt-2">
                <div className="glass flex items-center gap-3 px-4 py-2.5" style={{ borderRadius: 20 }}>
                  <img src="/logo-512.png" className="h-8 w-8 rounded-[10px]" draggable={false} />
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="flex items-center gap-2 text-sm font-bold"><Dot state="online" /><span className="truncate">{L.server?.name}</span></div>
                    <div className="text-[11px]" style={{ color: "var(--muted)" }}>{L.ping || "—"} ms · {L.server?.ip}</div>
                  </div>
                  <button className="rounded-xl px-3 py-1.5 text-sm font-bold cursor-pointer" style={{ background: "rgba(0,0,0,.3)", border: "1px solid var(--border)" }} onClick={() => { select(); setThemes(true); }}>✦ Motyw</button>
                  <button className="rounded-xl px-3 py-1.5 text-sm cursor-pointer" style={{ background: "rgba(0,0,0,.3)", border: "1px solid var(--border)" }} onClick={() => link.disconnect()} aria-label="Rozłącz">⏻</button>
                </div>
              </header>
              <div className="relative flex-1 overflow-hidden safe-x">
                <AnimatePresence mode="wait">
                  <motion.div key={tab} className="h-full" initial={{ opacity: 0, x: 40, scale: 0.97 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: -40, scale: 0.97 }} transition={{ duration: 0.22 }}>
                    {tab === "gyro" ? <Gyro /> : tab === "keys" ? <Keyboard /> : tab === "pad" ? <Touchpad /> : tab === "pres" ? <Presenter /> : <Media />}
                  </motion.div>
                </AnimatePresence>
              </div>
              {/* dolna nawigacja */}
              <nav className="safe-bottom safe-x px-3 pt-1">
                <div className="glass mb-2 grid grid-cols-5 gap-1 p-1.5" style={{ borderRadius: 24 }}>
                  {TABS.map((t) => (
                    <button key={t.id} onClick={() => { select(); setTab(t.id); }} className="relative flex flex-col items-center rounded-2xl py-2 text-[11px] font-bold cursor-pointer" style={{ color: tab === t.id ? "var(--text)" : "var(--muted)" }}>
                      {tab === t.id && <motion.span layoutId="pilot-nav" className="absolute inset-0 rounded-2xl" style={{ background: "linear-gradient(135deg, color-mix(in srgb, var(--accent) 34%, transparent), color-mix(in srgb, var(--accent2) 20%, transparent))", border: "1px solid var(--border)", boxShadow: "0 0 18px -4px var(--glow)" }} transition={{ type: "spring", stiffness: 420, damping: 32 }} />}
                      <motion.span className="relative text-xl leading-none" animate={{ scale: tab === t.id ? 1.18 : 1, y: tab === t.id ? -1 : 0 }} style={{ color: tab === t.id ? "var(--accent)" : undefined }}>{t.icon}</motion.span>
                      <span className="relative mt-0.5">{t.label}</span>
                    </button>
                  ))}
                </div>
              </nav>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* arkusz motywów */}
      <AnimatePresence>
        {themes && (
          <motion.div className="fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setThemes(false)}>
            <motion.div className="glass safe-bottom w-full max-h-[82%] overflow-y-auto p-5" style={{ borderRadius: "30px 30px 0 0" }} initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 260, damping: 30 }} onClick={(e) => e.stopPropagation()}>
              <div className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-white/30" />
              <div className="mb-1 text-lg font-extrabold">Motywy</div>
              <div className="mb-4 text-xs" style={{ color: "var(--muted)" }}>Zmiana działa od razu na telefonie i na komputerze.</div>
              <ThemePicker compact />
              <button className="btn mt-5 w-full" onClick={() => setThemes(false)}>Gotowe</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
