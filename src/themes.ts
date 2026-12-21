export type ThemeId = "ironman" | "spiderman" | "scarletwitch" | "segesta" | "cyberneon" | "quantumfrost";

export interface Theme {
  id: ThemeId;
  name: string;
  tagline: string;
  /** zmienne CSS (kolory animowane przez @property) */
  vars: Record<string, string>;
  swatch: string[];
}

const base = (v: Record<string, string>) => v;

export const THEMES: Theme[] = [
  {
    id: "segesta",
    name: "Segesta Sunset",
    tagline: "Fiolet, złoto i róż zachodu słońca",
    swatch: ["#9b6bff", "#ffb347", "#ff6fa5"],
    vars: base({
      "--accent": "#b48cff", "--accent2": "#ffb347", "--glow": "#ff6fa5",
      "--tint-a": "#5b2bd0", "--tint-b": "#ff6fa5", "--tint-c": "#ffb347",
      "--panel": "rgba(34, 18, 66, 0.42)", "--border": "rgba(214, 190, 255, 0.28)",
      "--text": "#f6f0ff", "--muted": "#b9a9d9",
      "--key-bg": "rgba(190, 160, 255, 0.16)", "--key-border": "rgba(230, 210, 255, 0.45)",
      "--key-glow": "rgba(255, 111, 165, 0.35)", "--dim": "rgba(14, 6, 30, 0.55)",
    }),
  },
  {
    id: "ironman",
    name: "Iron Man",
    tagline: "HUD, reaktor łukowy, czerwień i złoto",
    swatch: ["#ff2a3d", "#ffc83d", "#9be8ff"],
    vars: base({
      "--accent": "#ffc83d", "--accent2": "#ff2a3d", "--glow": "#ff2a3d",
      "--tint-a": "#b3121f", "--tint-b": "#ff5a1f", "--tint-c": "#ffc83d",
      "--panel": "rgba(48, 8, 14, 0.46)", "--border": "rgba(255, 200, 61, 0.38)",
      "--text": "#fff5e0", "--muted": "#e0b79a",
      "--key-bg": "rgba(255, 42, 61, 0.18)", "--key-border": "rgba(255, 200, 61, 0.55)",
      "--key-glow": "rgba(255, 200, 61, 0.38)", "--dim": "rgba(26, 3, 6, 0.6)",
    }),
  },
  {
    id: "spiderman",
    name: "Spider-Man",
    tagline: "Czerwień, błękit i pajęcze sieci",
    swatch: ["#ff2b35", "#2f6bff", "#ffffff"],
    vars: base({
      "--accent": "#ff4650", "--accent2": "#4d86ff", "--glow": "#2f6bff",
      "--tint-a": "#c4141e", "--tint-b": "#1c3f9e", "--tint-c": "#ff4650",
      "--panel": "rgba(14, 20, 56, 0.48)", "--border": "rgba(255, 255, 255, 0.3)",
      "--text": "#f4f7ff", "--muted": "#a9b6e0",
      "--key-bg": "rgba(77, 134, 255, 0.18)", "--key-border": "rgba(255, 255, 255, 0.5)",
      "--key-glow": "rgba(255, 70, 80, 0.4)", "--dim": "rgba(5, 8, 28, 0.6)",
    }),
  },
  {
    id: "scarletwitch",
    name: "Scarlet Witch",
    tagline: "Szkarłat, runy i magia chaosu",
    swatch: ["#ff2d55", "#ff8a7a", "#5c0a28"],
    vars: base({
      "--accent": "#ff4d73", "--accent2": "#ff9a8a", "--glow": "#ff2d55",
      "--tint-a": "#a1123a", "--tint-b": "#ff2d55", "--tint-c": "#ff8a7a",
      "--panel": "rgba(44, 6, 24, 0.5)", "--border": "rgba(255, 138, 122, 0.38)",
      "--text": "#ffeef0", "--muted": "#e6aab5",
      "--key-bg": "rgba(255, 45, 85, 0.18)", "--key-border": "rgba(255, 154, 138, 0.55)",
      "--key-glow": "rgba(255, 45, 85, 0.45)", "--dim": "rgba(24, 2, 12, 0.6)",
    }),
  },
  {
    id: "cyberneon",
    name: "Cyber Neon",
    tagline: "Cyjan i magenta, siatka, glitch",
    swatch: ["#17e7ff", "#ff2bd6", "#0a0420"],
    vars: base({
      "--accent": "#17e7ff", "--accent2": "#ff2bd6", "--glow": "#ff2bd6",
      "--tint-a": "#0a4fd8", "--tint-b": "#ff2bd6", "--tint-c": "#17e7ff",
      "--panel": "rgba(8, 6, 34, 0.55)", "--border": "rgba(23, 231, 255, 0.4)",
      "--text": "#eafcff", "--muted": "#8cc9d6",
      "--key-bg": "rgba(23, 231, 255, 0.12)", "--key-border": "rgba(23, 231, 255, 0.6)",
      "--key-glow": "rgba(255, 43, 214, 0.45)", "--dim": "rgba(3, 2, 18, 0.62)",
    }),
  },
  {
    id: "quantumfrost",
    name: "Quantum Frost",
    tagline: "Lód, błękit i kryształowe blury",
    swatch: ["#b5f0ff", "#4aa3ff", "#ffffff"],
    vars: base({
      "--accent": "#9fe8ff", "--accent2": "#4aa3ff", "--glow": "#7fd2ff",
      "--tint-a": "#1a5fb4", "--tint-b": "#7fd2ff", "--tint-c": "#e6fbff",
      "--panel": "rgba(14, 40, 78, 0.42)", "--border": "rgba(200, 240, 255, 0.4)",
      "--text": "#f0fbff", "--muted": "#a6c9de",
      "--key-bg": "rgba(200, 240, 255, 0.16)", "--key-border": "rgba(220, 247, 255, 0.6)",
      "--key-glow": "rgba(127, 210, 255, 0.45)", "--dim": "rgba(4, 14, 34, 0.55)",
    }),
  },
];

export const THEME_MAP: Record<string, Theme> = Object.fromEntries(THEMES.map((t) => [t.id, t]));
export const DEFAULT_THEME: ThemeId = "segesta";

export const art = (id: string, file: "emblem" | "extra" | "pattern" | "accent") => `/themes/${id}/${file}.svg`;
