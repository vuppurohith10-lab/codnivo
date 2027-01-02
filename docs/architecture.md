# Codnivo Architecture & Verification Guide

## Folder Layout
```
codnivo/
├── apps/pi-lab/            # Standalone Raspberry Pi 4 3D Pyodide app and Linux guest (apps/pi-lab/linux/)
├── deploy/                 # Hosting deployment configs
├── docs/                   # Architecture & engineering documentation
├── functions/api/          # Cloudflare Pages Functions (strict origin, Zod & header policy)
├── public/                 # Static assets, bespoke 3D course covers, /syllabus/*, /learn/*, sitemap.xml
├── scripts/                # Build, SEO generator, client secret guard, backup
├── server/                 # Node/Express API, D1/Cloudflare account handlers, AES-256-GCM progress store, clang worker
├── src/
│   ├── ai/                 # Nivo AI tutor engine, streaming client, drawer UI, editor snapshot hook
│   ├── components/         # Shared React UI (macOS glassmorphic AuthStage, Celebration, StudyNotes, Panels, Admin)
│   ├── courses/            # Ten modular tracks (130 modules): c, python, java, git, arduino, esp32, pico, stm32, rpi, os
│   ├── data/               # Track registry (learning-catalog.js), study logic, and module notes across all ten tracks
│   ├── simulators/hardware/# Shared Uno/ESP32/Pico/STM32 circuit engine, zero-eval sim, Three.js 3D workbench
│   ├── styles/             # Scoped stylesheets (reduced-motion & mobile-first safe)
│   └── main.jsx            # SPA root & router
└── tests/                  # Unit, security, capacity (1k/5k), circuit stress & Playwright browser suites
```

## Installed Plugins & Frameworks
- **`motion`** (`motiondivision/motion`) — highest-starred React animation & layout morphing library.
- **`zod`** (`colinhacks/zod`) — highest-starred JS/TS runtime schema validator (`server/request-policy.js`).
- **`three`**, **`lucide-react`**, **`react 19`**, **`@live-codes/clang-wasm`**, **`helmet`**, **`express-rate-limit`**, **`jose`**, **`google-auth-library`**, **`nodemailer`**.

## Security, Encryption & API Keys
- **Progress encryption:** AES-256-GCM (`gcm1.`) with per-student AAD, random 96-bit IV, and key rotation (`PROGRESS_KEY` + optional `PROGRESS_PREVIOUS_KEY`).
- **Passwords:** `scrypt` (N=131072, r=8, p=1) with timing-safe verification and concurrency semaphore.
- **Request safety:** Strict same-origin/`Sec-Fetch-Site` check, `X-Codnivo: 1`, 12 KB streamed body cap, Zod JSON object validation, strict CSP on `/` (and isolated COOP/COEP CSP on `/pi-lab/*` only).
- **Client leak guard:** `scripts/check-client.mjs` fails builds if any secret name or private key appears in `dist/`.
- **Production env secrets (never committed):** `PROGRESS_KEY`, `OTP_SECRET`, `RESEND_API_KEY`, `OTP_FROM`, `GOOGLE_CLIENT_ID`, `ADMIN_GOOGLE_EMAIL`, `ACCOUNT_PROXY_SECRET`.

## Courses & Track Registry
The ten course tracks (130 modules total) are registered in [`src/data/learning-catalog.js`](../src/data/learning-catalog.js):

- **Software & systems:** `c` (C Programming, 21 modules), `python` (Python 3, 15 modules), `java` (Java, 11 modules), `git` (Git & GitHub, 9 modules), `os` (Operating Systems, 14 modules).
- **Microcontrollers & embedded:** `arduino` (Arduino Uno R3, 14 modules), `esp32` (ESP32, 12 modules), `pico` (Raspberry Pi Pico, 12 modules), `stm32` (STM32 Nucleo, 10 modules), `rpi` (Raspberry Pi 4, 12 modules).

## Hardware Simulators & Boards (18 Components)
The shared microcontroller runtime in [`src/simulators/hardware/`](../src/simulators/hardware/) ([`boards.js`](../src/simulators/hardware/boards.js), [`arduino-sim.js`](../src/simulators/hardware/arduino-sim.js), [`ArduinoLab.jsx`](../src/simulators/hardware/ArduinoLab.jsx)) supports **four MCU targets** on one circuit engine and Three.js workbench with shared I²C (`SDA`/`SCL`) and SPI (`MOSI`/`SCK` + `CS`/`DC`/`RST`) buses: **Arduino Uno R3** (`uno`), **ESP32 DevKit V1** (`esp32`), **Raspberry Pi Pico** (`pico`), and **STM32 Nucleo** (`stm32`).

Shared workbench components (18):
`led`, `rgb`, `button`, `buzzer`, `servo`, `pot`, `touch`, `ultrasonic`, `lcd` (LCD1602 I²C), `dht22`, **`tft` (ILI9341 SPI 320×240)**, **`oled` (SSD1306 I²C 128×64)**, **`bme280` (I²C)**, **`pir` (HC-SR501)**, **`relay`**, **`ldr`**, **`neopixel` (WS2812B)**, and **`max7219` (SPI 8×8 matrix)**.

**Fifth board — Raspberry Pi 4 & Linux guest ([`apps/pi-lab/`](../apps/pi-lab/)):** Built as a separate Vite/React app into `apps/pi-lab/dist` and served under isolated COOP/COEP headers at `/pi-lab/`. The Pi hardware workbench lives in [`apps/pi-lab/src/`](../apps/pi-lab/src/) and the Linux guest runtime/image lives in [`apps/pi-lab/linux/`](../apps/pi-lab/linux/) (driven by [`LinuxLab.jsx`](../apps/pi-lab/src/LinuxLab.jsx) and [`linux.worker.js`](../apps/pi-lab/src/linux.worker.js)).

## Verification
All scripts below are defined in [`package.json`](../package.json) and run in the maintained CI workflow [`.github/workflows/checks.yml`](../.github/workflows/checks.yml) (see [`tests/`](../tests/)):

```bash
npm run lint
npm run test:cloud && npm run test:pages
npm run test:arduino && npm run test:esp32 && npm run test:pico && npm run test:stm32 && npm run test:python && npm run test:rpi
npm run test:git && npm run test:java && npm run test:java-jdk
npm run test:nivo && npm run test:nivo-pi
npm run test:stress
npm test && npm run test:assessments
npm run build:pages
npm run test:linux && npm run test:pico-browser && npm run test:python-browser && npm run test:git-browser
npm run test:notes && npm run test:panels && npm run test:reviews && npm run test:agent-browser && npm run smoke
```
