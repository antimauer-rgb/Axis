import { useSyncExternalStore } from "react";
import { DEFAULT_THEME, THEME_MAP, art } from "./themes";

type Listener = () => void;
const KEY = "axis.theme";

let current: string = (() => {
  try {
    const t = localStorage.getItem(KEY);
    return t && THEME_MAP[t] ? t : DEFAULT_THEME;
  } catch {
    return DEFAULT_THEME;
  }
})();
const listeners = new Set<Listener>();
/** wywoływane, gdy motyw zmienił użytkownik lokalnie (do wysłania na drugą stronę) */
let onLocalChange: ((id: string) => void) | null = null;

export function applyTheme(id: string) {
  const t = THEME_MAP[id];
  if (!t) return;
  const root = document.documentElement;
  for (const [k, v] of Object.entries(t.vars)) root.style.setProperty(k, v);
  root.style.setProperty("--accent-url", `url(${art(id, "accent")})`);
  root.dataset.theme = id;
}

export function setTheme(id: string, source: "local" | "remote" = "local") {
  if (!THEME_MAP[id] || id === current) {
    if (THEME_MAP[id]) applyTheme(id);
    return;
  }
  current = id;
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* brak storage */
  }
  applyTheme(id);
  listeners.forEach((l) => l());
  if (source === "local") onLocalChange?.(id);
}

export function setLocalChangeHandler(fn: ((id: string) => void) | null) {
  onLocalChange = fn;
}

export const getTheme = () => current;

export function useTheme(): string {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}

applyTheme(current);
