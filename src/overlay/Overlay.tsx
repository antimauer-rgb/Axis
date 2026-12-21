import { motion } from "framer-motion";
import { useEffect } from "react";
import { listen } from "@tauri-apps/api/event";
import { setTheme, useTheme } from "../themeStore";
import { THEME_MAP } from "../themes";

/** Przezroczyste, "click-through" okno na monitorze serwera: środek (punkt zerowy) żyroskopu. */
export default function Overlay() {
  const id = useTheme();
  const t = THEME_MAP[id];
  useEffect(() => {
    document.documentElement.style.background = "transparent";
    if (!(window as any).__TAURI_INTERNALS__) return;
    const un = listen<any>("state", (e) => e.payload?.settings?.theme && setTheme(e.payload.settings.theme, "remote"));
    return () => void un.then((f) => f());
  }, []);
  const c = t.swatch[0];
  return (
    <div className="fixed inset-0 flex items-center justify-center" style={{ pointerEvents: "none" }}>
      <motion.div className="relative" initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 180, damping: 14 }}>
        <motion.div className="absolute rounded-full border-2" style={{ width: 120, height: 120, left: -60, top: -60, borderColor: c }}
          animate={{ scale: [0.6, 1.8], opacity: [0.8, 0] }} transition={{ duration: 2, repeat: Infinity, ease: "easeOut" }} />
        <motion.svg width="96" height="96" viewBox="0 0 96 96" style={{ position: "absolute", left: -48, top: -48, filter: `drop-shadow(0 0 8px ${c})` }}
          animate={{ rotate: 360 }} transition={{ duration: 18, repeat: Infinity, ease: "linear" }}>
          <circle cx="48" cy="48" r="34" fill="none" stroke={c} strokeWidth="1.5" strokeDasharray="4 8" opacity="0.8" />
          <circle cx="48" cy="48" r="22" fill="none" stroke="white" strokeWidth="1" opacity="0.5" />
        </motion.svg>
        <svg width="96" height="96" viewBox="0 0 96 96" style={{ position: "absolute", left: -48, top: -48, filter: `drop-shadow(0 0 6px ${c})` }}>
          <path d="M48 8 V30 M48 66 V88 M8 48 H30 M66 48 H88" stroke={c} strokeWidth="2" strokeLinecap="round" />
          <circle cx="48" cy="48" r="3" fill="white" />
        </svg>
      </motion.div>
    </div>
  );
}
