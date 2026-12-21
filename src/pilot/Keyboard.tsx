import { useEffect, useRef, useState } from "react";
import { link } from "./link";
import { select, tick } from "./haptics";

type K = { l: string; k: string; w?: number; mod?: boolean; t?: string };

const row = (s: string): K[] => s.split("").map((c) => ({ l: c, k: c }));
const LETTERS: K[][] = [
  [...row("1234567890"), { l: "⌫", k: "backspace", w: 1.5 }],
  [...row("qwertyuiop")],
  [{ l: "", k: "", w: 0.5 }, ...row("asdfghjkl"), { l: "", k: "", w: 0.5 }],
  [{ l: "⇧", k: "shift", w: 1.5, mod: true }, ...row("zxcvbnm"), { l: ",", k: "," }, { l: ".", k: "." }],
  [{ l: "Ctrl", k: "ctrl", w: 1.3, mod: true }, { l: "Win", k: "meta", w: 1.2, mod: true }, { l: "Alt", k: "alt", w: 1.2, mod: true }, { l: "Spacja", k: "space", w: 4 }, { l: "ą ę ś…", k: "@pl", w: 1.4 }, { l: "↵", k: "enter", w: 1.5 }],
];
const PL: K[][] = [
  [{ l: "ą", k: "ą", t: "ą" }, { l: "ć", k: "ć", t: "ć" }, { l: "ę", k: "ę", t: "ę" }, { l: "ł", k: "ł", t: "ł" }, { l: "ń", k: "ń", t: "ń" }],
  [{ l: "ó", k: "ó", t: "ó" }, { l: "ś", k: "ś", t: "ś" }, { l: "ź", k: "ź", t: "ź" }, { l: "ż", k: "ż", t: "ż" }, { l: "ABC", k: "@abc" }],
];
const FN: K[][] = [
  [...Array.from({ length: 6 }, (_, i) => ({ l: `F${i + 1}`, k: `f${i + 1}` }))],
  [...Array.from({ length: 6 }, (_, i) => ({ l: `F${i + 7}`, k: `f${i + 7}` }))],
  [{ l: "Esc", k: "esc" }, { l: "Tab", k: "tab" }, { l: "Home", k: "home" }, { l: "End", k: "end" }, { l: "PgUp", k: "pgup" }, { l: "PgDn", k: "pgdn" }],
  [{ l: "Del", k: "delete" }, { l: "Caps", k: "caps" }, { l: "Ctrl", k: "ctrl", mod: true }, { l: "Alt", k: "alt", mod: true }, { l: "⇧", k: "shift", mod: true }, { l: "Win", k: "meta", mod: true }],
];
const NAV: K[][] = [
  [{ l: "", k: "", w: 1 }, { l: "▲", k: "up" }, { l: "", k: "", w: 1 }],
  [{ l: "◀", k: "left" }, { l: "▼", k: "down" }, { l: "▶", k: "right" }],
];
const MEDIA: K[][] = [
  [{ l: "⏮", k: "prev" }, { l: "⏯", k: "playpause" }, { l: "⏭", k: "next" }],
  [{ l: "🔉", k: "voldown" }, { l: "🔇", k: "mute" }, { l: "🔊", k: "volup" }],
];

export default function Keyboard() {
  const [layer, setLayer] = useState<"abc" | "pl" | "fn">("abc");
  const [mods, setMods] = useState<Record<string, boolean>>({});
  const [caps, setCaps] = useState(false);
  useEffect(() => { link.setMode("keyboard"); return () => link.setMode("idle"); }, []);

  const press = (k: K) => {
    if (k.k === "@pl") return setLayer("pl");
    if (k.k === "@abc") return setLayer("abc");
    if (!k.k) return;
    tick("light");
    if (k.mod) { setMods((m) => ({ ...m, [k.k]: !m[k.k] })); return; }
    if (k.t) { link.send({ t: "tx", s: mods.shift || caps ? k.t.toUpperCase() : k.t }); setMods({}); return; }
    const active = Object.keys(mods).filter((m) => mods[m]);
    if (active.length) link.send({ t: "kc", keys: [...active, k.k] });
    else if (mods.shift || caps) link.send({ t: "kc", keys: ["shift", k.k] });
    else link.send({ t: "kt", k: k.k });
    if (active.length) setMods({});
  };

  const tabs = [{ id: "abc", l: "ABC" }, { id: "pl", l: "PL" }, { id: "fn", l: "F · Nawigacja · Media" }] as const;
  return (
    <div className="flex h-full flex-col px-3 pb-3">
      <TextBar />
      <div className="mb-2 flex gap-2">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => { select(); setLayer(t.id); }} className="rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer" style={{ background: layer === t.id ? "color-mix(in srgb, var(--accent) 30%, transparent)" : "rgba(0,0,0,.28)", border: `1px solid ${layer === t.id ? "var(--accent)" : "var(--border)"}` }}>{t.l}</button>
        ))}
        <button onClick={() => { select(); setCaps(!caps); }} className="ml-auto rounded-full px-3.5 py-1.5 text-xs font-bold cursor-pointer" style={{ background: caps ? "color-mix(in srgb, var(--accent) 30%, transparent)" : "rgba(0,0,0,.28)", border: `1px solid ${caps ? "var(--accent)" : "var(--border)"}` }}>CAPS</button>
      </div>
      <div className="flex flex-1 flex-col gap-1.5">
        {layer === "abc" && <Rows rows={LETTERS} mods={mods} caps={caps} onPress={press} />}
        {layer === "pl" && <Rows rows={PL} mods={mods} caps={caps} onPress={press} />}
        {layer === "fn" && (<>
          <Rows rows={FN} mods={mods} caps={caps} onPress={press} />
          <div className="flex flex-1 gap-3">
            <div className="flex flex-1 flex-col gap-1.5"><Rows rows={NAV} mods={mods} caps={caps} onPress={press} /></div>
            <div className="flex flex-1 flex-col gap-1.5"><Rows rows={MEDIA} mods={mods} caps={caps} onPress={press} /></div>
          </div>
        </>)}
      </div>
    </div>
  );
}

function Rows({ rows, mods, caps, onPress }: { rows: K[][]; mods: Record<string, boolean>; caps: boolean; onPress: (k: K) => void }) {
  return (<>{rows.map((r, i) => (
    <div key={i} className="flex flex-1 gap-1.5" style={{ minHeight: 44 }}>
      {r.map((k, j) => (k.k === "" && !k.l ? <div key={j} style={{ flex: k.w ?? 1 }} /> : <KeyBtn key={j} k={k} latched={!!mods[k.k] || (k.k === "shift" && caps)} onPress={onPress} />))}
    </div>
  ))}</>);
}

function KeyBtn({ k, latched, onPress }: { k: K; latched: boolean; onPress: (k: K) => void }) {
  const [p, setP] = useState(false);
  const rep = useRef<number | null>(null);
  const stop = () => { setP(false); if (rep.current) { clearInterval(rep.current); rep.current = null; } };
  return (
    <button className={`key ${p ? "pressed" : ""} ${latched ? "latched" : ""}`} style={{ flex: k.w ?? 1, fontSize: k.l.length > 2 ? 12 : 17 }}
      onPointerDown={() => { setP(true); onPress(k); if (k.k === "backspace" || k.k === "left" || k.k === "right" || k.k === "up" || k.k === "down" || k.k === "volup" || k.k === "voldown") rep.current = window.setInterval(() => onPress(k), 110); }}
      onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}>
      {k.l}
    </button>
  );
}

/** Wpisywanie dowolnego tekstu (np. z klawiatury iOS) i wysyłka jednym ruchem. */
function TextBar() {
  const [v, setV] = useState("");
  const send = () => { if (v) { link.send({ t: "tx", s: v }); setV(""); tick("medium"); } };
  return (
    <div className="mb-2 flex gap-2">
      <input className="input" placeholder="Wpisz tekst i wyślij na komputer…" value={v} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} style={{ userSelect: "text" }} />
      <button className="btn" onClick={send}>Wyślij</button>
    </div>
  );
}
