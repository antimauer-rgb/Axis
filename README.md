<p align="center"><img src="public/logo-512.png" width="140" alt="Axis"></p>

<h1 align="center">AXIS – Innovative Remote Control</h1>

<p align="center">Telefon jako pilot do komputera: żyroskop, touchpad, przezroczysta klawiatura i sześć motywów synchronizowanych PC ↔ telefon.</p>

<p align="center"><b>➡ Strona pobierania: <a href="https://axis-remote.netlify.app">https://axis-remote.netlify.app</a></b></p>

---

## Co to jest

| Aplikacja | Platforma | Rola |
|---|---|---|
| **Axis Server** | Windows (`.exe`, `.msi`), opcjonalnie macOS/Linux | serwer połączeń + odbiornik myszy i klawiatury |
| **Axis Pilot** | iOS (`.ipa`) | pilot: żyroskop, touchpad, klawiatura, prezenter, media |

Obie to jedna baza kodu: **Tauri 2.0 (Rust) + React / TypeScript + Tailwind + Framer Motion**. Frontend sam wybiera widok (serwer na desktopie, pilot na iOS).

### Funkcje
- **Żyroskop** – ruch telefonu przesuwa kursor; celownik środka na monitorze serwera (przezroczysty overlay click‑through), recenter, tłumienie drgań, strefa martwa, czułość synchronizowana z PC.
- **Touchpad** – jeden palec: ruch, stuknięcie: LPM, dwa palce: scroll / PPM, stuknij‑i‑przeciągnij: drag, osobne kółko przewijania i przyciski LPM/ŚPM/PPM.
- **Przezroczysta klawiatura** – glassmorphism (`backdrop-blur`), neonowe krawędzie, akcenty SVG motywu; Ctrl/Alt/Shift/Win (zatrzaskiwane), Tab, Esc, strzałki, F1–F12, media, polskie znaki, pole „wyślij tekst”.
- **Prezenter / skróty / media** – slajdy, F5, czarny/biały ekran, Alt+Tab, głośność z powtarzaniem.
- **Auto‑connect** – serwer i telefon zapamiętują się (token urządzenia). Po starcie aplikacji telefon łączy się sam – także gdy zmieni się IP (rozpoznaje serwer po ID przez UDP/mDNS).
- **Motywy** – Iron Man, Spider‑Man, Scarlet Witch, Segesta Sunset, Cyber Neon, Quantum Frost. Każdy ma własne SVG (`public/themes/<id>/`: `emblem`, `extra`, `pattern`, `accent`), gradienty, poświaty i kolory klawiszy. Zmiana na PC lub telefonie od razu zmienia drugą stronę; motyw jest zapisany na serwerze i przywracany po ponownym połączeniu.
- **Wybór sieci na PC** – lista kart (Wi‑Fi / Ethernet / inne), IP, port, tryb **LAN / sieć lokalna / zdalnie przez internet**, status, publiczny IP.
- **Praca w tle** – start zminimalizowany, ikona w trayu (menu: Pokaż / Ukryj / Zakończ), zamknięcie okna → tray, autostart z systemem.
- **Splash** z logo na PC i iOS oraz animacje przejść, hoverów i przełączania motywów.

### Protokół (WebSocket, JSON)
`hello {id,name,pin|token}` → `welcome {token,theme,sens,dead}` · `mm`/`gy` (ruch), `sc` (scroll), `mb` (przyciski), `k`/`kt`/`kc` (klawisze), `tx` (tekst), `rc` (recenter), `theme`, `cfg`, `hb` (heartbeat co 3 s z pingiem, baterią i trybem).
Discovery: UDP `47800` (sonda `AXIS_DISCOVER`) + beacon na `47801` + mDNS `_axis._tcp`.
Po 5 błędnych PIN‑ach adres IP jest blokowany na 60 s.

---

## Instalacja

### Windows (`.exe` / `.msi`)
1. Pobierz **Axis‑Setup.exe** (lub **Axis.msi**) ze [strony pobierania](https://axis-remote.netlify.app).
2. **SmartScreen**: aplikacja nie ma certyfikatu EV, więc kliknij **Więcej informacji → Uruchom mimo to**.
3. Zezwól na dostęp w Zaporze Windows (sieć prywatna) – inaczej telefon nie zobaczy serwera.
4. Axis startuje zminimalizowany; ikona jest na pasku zadań i w trayu. Otwórz ją i odczytaj **PIN** w zakładce *Status*.

### iPhone / iPad (`.ipa`, bez App Store)
`Axis.ipa` jest **niepodpisany** – trzeba go podpisać przy instalacji:
- **AltStore** – zainstaluj AltServer na komputerze, w AltStore → *My Apps → +* wybierz `Axis.ipa`; zaloguj się darmowym Apple ID (aplikacja ważna 7 dni, odnawiana automatycznie).
- **Sideloadly** – przeciągnij `Axis.ipa`, podaj Apple ID, *Start*.
- **TrollStore** (urządzenia z kompatybilną wersją iOS) – otwórz `.ipa` w TrollStore → *Install*, bez wygasania.
- **ESign** – zaimportuj `.ipa`, podpisz własnym certyfikatem, zainstaluj.

Następnie: *Ustawienia → Ogólne → VPN i zarządzanie urządzeniem →* zaufaj profilowi. Przy pierwszym uruchomieniu zezwól na **sieć lokalną** i **ruch i orientację** (żyroskop).

### Pierwsze parowanie
Telefon i komputer w tej samej sieci → otwórz Axis Pilot → wybierz komputer z listy → wpisz PIN. Od tej pory łączą się same.

---

## Rozwój

Wymagania: Node 20+, Rust stable, [wymagania Tauri 2](https://v2.tauri.app/start/prerequisites/), dla iOS: macOS + Xcode.

```bash
npm install
npm run tauri dev            # Axis Server (desktop)
npm run tauri ios dev        # Axis Pilot (wymaga: npx tauri ios init)
npm run build                # sam frontend
python3 scripts/make-icons.py    # ikony (.ico/.icns/iOS/favicon) z public/logo.svg
python3 scripts/make-themes.py   # SVG motywów
```

Podgląd UI w przeglądarce: `npm run dev`, potem `?mode=server` lub `?mode=pilot` (w przeglądarce serwer pokazuje dane demonstracyjne).

### Struktura
```
src/            React (server/, pilot/, overlay/, components/, themes.ts)
src-tauri/      Rust: server.rs (WS), discovery.rs, input.rs (enigo), desktop.rs (tray, overlay), state.rs, netinfo.rs
public/         logo.svg, bg.jpg, ikony, themes/<id>/*.svg
site/           landing page (statyczna) + config.js
netlify.toml    publish=site, proxy /downloads/* → branch downloads
.github/workflows/build.yml
```

## Strona na Netlify
1. Netlify → *Add new site → Import from GitHub* → repo `Axis`. Ustawienia z `netlify.toml` (publish `site`, brak buildu).
2. Nazwa strony: `axis-remote` (lub własna – wtedy popraw link w README).
3. Właściciel repo / branch plików ustawiasz w `site/config.js` oraz w regule proxy w `netlify.toml`.

## GitHub Actions i dystrybucja (bez Releases)
Workflow `build.yml` (push do `main` lub ręcznie):
1. **windows** – `tauri build` → `Axis-Setup.exe`, `Axis.msi`.
2. **ios** (`macos-latest`) – `tauri icon` → `tauri ios init` → wyłączenie podpisywania → `tauri ios build` → archiwum → `Payload/Axis.app` → **`Axis.ipa`**.
3. **extra** (opcjonalnie) – Linux `.AppImage`/`.deb`, macOS `.dmg`.
4. **publish** – kopiuje pliki do brancha **`downloads`** jednym commitem (historia nie rośnie). Strona Netlify serwuje je pod `/downloads/<plik>` jako zwykłe publiczne pliki, bez logowania.

Repozytorium musi być **publiczne**, żeby pliki z brancha `downloads` były dostępne dla każdego.

## Ograniczenia, o których warto wiedzieć
- iOS nie udostępnia WebView poziomu baterii – na PC pole „bateria telefonu” pokaże „—” (na Androidzie / w przeglądarkach z Battery API działa).
- Tryb „zdalnie przez internet” wymaga przekierowania portu na routerze; ruch nie jest szyfrowany (WebSocket `ws://`), więc używaj silnego PIN‑u i najlepiej VPN.
- Emulacja wejścia na macOS wymaga zgody *Dostępność*; na Linux/Wayland może być ograniczona.
