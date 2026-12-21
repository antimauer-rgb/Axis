import { motion } from "framer-motion";
import { useEffect } from "react";

/** Animacja startowa: logo → napis → płynne przejście do UI. */
export default function Splash({ onDone, duration = 2600 }: { onDone: () => void; duration?: number }) {
  useEffect(() => {
    const t = setTimeout(onDone, duration);
    return () => clearTimeout(t);
  }, [onDone, duration]);
  return (
    <motion.div className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden"
      style={{ background: "radial-gradient(circle at 50% 40%, #2a1466, #0c0618 70%)" }}
      initial={{ opacity: 1 }} exit={{ opacity: 0, scale: 1.08, filter: "blur(18px)" }} transition={{ duration: 0.8, ease: "easeInOut" }}>
      <div className="absolute inset-0 bg-center bg-cover opacity-30" style={{ backgroundImage: "url(/bg.jpg)" }} />
      {[0, 1, 2].map((i) => (
        <motion.div key={i} className="absolute rounded-full border" style={{ width: 220, height: 220, borderColor: "rgba(190,160,255,.6)" }}
          initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 3.2, opacity: [0, 0.7, 0] }} transition={{ duration: 2.4, delay: 0.3 + i * 0.5, repeat: Infinity, ease: "easeOut" }} />
      ))}
      <motion.img src="/logo-512.png" alt="Axis" draggable={false} className="relative w-40 h-40 rounded-[36px]"
        style={{ boxShadow: "0 0 80px rgba(150,110,255,.7), 0 20px 60px rgba(0,0,0,.6)" }}
        initial={{ scale: 0.2, rotate: -25, opacity: 0 }} animate={{ scale: 1, rotate: 0, opacity: 1 }} transition={{ type: "spring", stiffness: 140, damping: 14, delay: 0.1 }} />
      <motion.div className="relative mt-8 text-5xl font-extrabold" style={{ letterSpacing: "0.5em", paddingLeft: "0.5em", color: "#f6f0ff", textShadow: "0 0 30px rgba(180,140,255,.9)" }}
        initial={{ opacity: 0, y: 20, letterSpacing: "1em" }} animate={{ opacity: 1, y: 0, letterSpacing: "0.5em" }} transition={{ delay: 0.7, duration: 0.9, ease: "easeOut" }}>
        AXIS
      </motion.div>
      <motion.div className="relative mt-2 text-xs tracking-[0.45em] uppercase" style={{ color: "#c9b8f0" }}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2, duration: 0.8 }}>
        Innovative Remote Control
      </motion.div>
      <motion.div className="relative mt-10 h-1 w-48 overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,.12)" }}
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.0 }}>
        <motion.div className="h-full rounded-full" style={{ background: "linear-gradient(90deg,#9b6bff,#ff6fa5,#ffb347)" }}
          initial={{ width: "0%" }} animate={{ width: "100%" }} transition={{ delay: 1.0, duration: duration / 1000 - 1.2, ease: "easeInOut" }} />
      </motion.div>
    </motion.div>
  );
}
