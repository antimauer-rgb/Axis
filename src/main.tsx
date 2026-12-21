import React from "react";
import ReactDOM from "react-dom/client";
import "./styles.css";
import "./themeStore";
import { invoke } from "@tauri-apps/api/core";
import ServerApp from "./server/ServerApp";
import PilotApp from "./pilot/PilotApp";
import Overlay from "./overlay/Overlay";

type Kind = "overlay" | "server" | "pilot";

async function detect(): Promise<Kind> {
  if ((window as any).__AXIS_OVERLAY__) return "overlay";
  const q = new URLSearchParams(location.search).get("mode");
  if (q === "pilot" || q === "server") return q;
  try {
    const p = await invoke<string>("platform");
    return p === "desktop" ? "server" : "pilot";
  } catch {
    // przeglądarka (podgląd / dev): telefon → pilot, reszta → serwer
    return /iPhone|iPad|Android|Mobile/i.test(navigator.userAgent) ? "pilot" : "server";
  }
}

detect().then((kind) => {
  if (kind === "overlay") document.body.classList.add("overlay-mode");
  const App = kind === "overlay" ? Overlay : kind === "server" ? ServerApp : PilotApp;
  ReactDOM.createRoot(document.getElementById("root")!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
});
