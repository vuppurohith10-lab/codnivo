# Codnivo Security Policy

Codnivo is designed to teach C17, Arduino Uno R3, ESP32 and Raspberry Pi Pico safely in the browser with strong web security defaults.

## Transport & Browser Security Policies
- **HTTPS / HSTS:** All traffic is served over HTTPS with `Strict-Transport-Security` (`max-age=31536000; includeSubDomains; preload`) on production domains.
- **Content Security Policy (CSP):** Restricts scripts, frames, connections, objects, and form targets strictly to Codnivo (`'self'`), WebAssembly (`'wasm-unsafe-eval'`), Google Identity (`https://accounts.google.com`) and Cloudflare Web Analytics. Blocks embedding with `frame-ancestors 'none'` and `X-Frame-Options: DENY`.
- **Browser Permissions:** Camera, microphone, geolocation, payment, USB, and motion sensors are explicitly disabled via `Permissions-Policy`.
- **Cross-Origin Isolation:** Uses `Cross-Origin-Opener-Policy: same-origin-allow-popups` (required for Google Sign-In popups), `Cross-Origin-Resource-Policy: same-origin`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: strict-origin-when-cross-origin`.

## Authentication, Sessions & Data Protection
- **Password Storage:** Production Node server uses `scrypt` (`N=131072, r=8, p=1`) with per-user random salt and constant-time comparison. Cloudflare D1 accounts use PBKDF2-SHA256 (`100,000` iterations) with per-user random salt.
- **Session Cookies:** Stored as opaque 256-bit random tokens hashed with SHA-256 server-side, delivered via `HttpOnly`, `Secure`, `SameSite=Lax` cookies (`__Host-codnivo` on Cloudflare Pages).
- **CSRF & Request Hygiene:** All state-changing POST requests require `Content-Type: application/json`, the custom `X-Codnivo: 1` header, same-origin validation when an `Origin` header is present, and strict 12 KB payload limits.
- **Rate Limiting:** Auth, password reset, and AI tutor endpoints are rate-limited per hashed client IP in SQLite / D1 / Express.
- **Code Execution Safety:** C programs compile and execute inside an isolated browser Web Worker using WebAssembly Clang with a 12-second execution timeout. Arduino sketches run inside an in-browser JavaScript simulator — no user code is executed on the server.

Pages applies the static policy in `scripts/build-pages.mjs`. The separate `functions/api/_middleware.js` applies a restrictive policy and private no-store caching to account and tutor responses, including streamed replies.

## Saved progress

Signed-in C course progress is encrypted on the server with AES-256-GCM and a fresh random nonce per write. The account ID is authenticated with the record. Legacy rows migrate on access. Passwords remain one-way hashes. Email addresses and display names are needed for account lookup and display. Guest progress, board-course progress and editor drafts use browser storage and are outside this encryption boundary.

## AI Tutor Privacy
- Code, diagnostics and virtual wiring are only shared through an editable attachment preview or text the learner submits. Attached exchanges are excluded from subsequent message history.
- Do not submit passwords, keys, or personal data to Nivo AI.
- Chat payloads are capped at 900 characters per question and rate-limited.

## Contact & Reporting a Vulnerability
Please report security issues privately via email:
- Email: `vuppurohith10@gmail.com`
- LinkedIn: https://www.linkedin.com/in/rohithvuppu/

Include steps to reproduce, the affected URL/file, and expected impact.
