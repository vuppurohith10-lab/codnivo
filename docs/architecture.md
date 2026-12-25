# Codnivo Architecture & Verification Guide

## Folder Layout
```
codnivo/
├── apps/pi-lab/            # Integrated Raspberry Pi 4 3D Pyodide simulator (Stress test tab removed)
├── deploy/                 # Hosting deployment configs
├── docs/                   # Architecture & engineering documentation
├── functions/api/          # Cloudflare Pages Functions (strict origin, Zod & header policy)
├── public/                 # Static assets, bespoke 3D course covers, /syllabus/*, /learn/*, sitemap.xml
├── scripts/                # Build, SEO generator, client secret guard, backup
├── server/                 # Node/Express API, D1/Cloudflare account handlers, AES-256-GCM progress store, clang worker
├── src/
│   ├── ai/                 # Nivo AI tutor engine, streaming client, drawer UI, editor snapshot hook
│   ├── components/         # Shared React UI (macOS glassmorphic AuthStage, Celebration, StudyNotes, Panels, Admin)
│   ├── courses/            # Six modular tracks: c, python, arduino, esp32, pico, rpi
│   ├── data/               # Verified module notes across all six tracks
│   ├── simulators/hardware/# Shared Uno/ESP32/Pico circuit engine, zero-eval sim, Three.js 3D workbench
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

## Hardware Simulators (18 Components)
Supports **Arduino Uno R3**, **ESP32 DevKit V1**, and **Raspberry Pi Pico (RP2040)** with shared I²C bus (`SDA`/`SCL`) and SPI bus (`MOSI`/`SCK` + dedicated `CS`/`DC`/`RST`):
`led`, `rgb`, `button`, `buzzer`, `servo`, `pot`, `touch`, `ultrasonic`, `lcd` (LCD1602 I²C), `dht22`, **`tft` (ILI9341 SPI 320×240)**, **`oled` (SSD1306 I²C 128×64)**, **`bme280` (I²C)**, **`pir` (HC-SR501)**, **`relay`**, **`ldr`**, **`neopixel` (WS2812B)**, and **`max7219` (SPI 8×8 matrix)**.

**Raspberry Pi 4 Simulator (`/pi-lab/`):** Integrated from `codnivo_features` with the Stress test tab removed, built separately into `apps/pi-lab/dist`, and served under isolated COOP/COEP headers.

## Verification
```bash
npm run lint
npm run test:cloud && npm run test:pages
npm run test:arduino && npm run test:esp32 && npm run test:pico && npm run test:python && npm run test:rpi
npm run test:stress
npm test && npm run test:assessments
npm run build:pages
npm run test:pico-browser && npm run test:python-browser && npm run test:panels && npm run test:reviews && npm run smoke
```
