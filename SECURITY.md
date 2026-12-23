# Codnivo Security Policy

Codnivo is designed to teach C17 and Arduino Uno R3 safely in the browser with strong web security defaults.

## Transport & Browser Security Policies
- **HTTPS / HSTS:** All traffic is served over HTTPS with `Strict-Transport-Security` (`max-age=31536000; includeSubDomains; preload`) on production domains.
- **Content Security Policy (CSP):** Restricts scripts, frames, connections, objects, and form targets strictly to Codnivo (`'self'`), WebAssembly (`'wasm-unsafe-eval'`), and Google Identity (`https://accounts.google.com`). Blocks embedding with `frame-ancestors 'none'` and `X-Frame-Options: DENY`.
- **Browser Permissions:** Camera, microphone, geolocation, payment, USB, and motion sensors are explicitly disabled via `Permissions-Policy`.
- **Cross-Origin Isolation:** Uses `Cross-Origin-Opener-Policy: same-origin-allow-popups` (required for Google Sign-In popups), `Cross-Origin-Resource-Policy: same-origin`, `X-Content-Type-Options: nosniff`, and `Referrer-Policy: strict-origin-when-cross-origin`.

## Authentication, Sessions & Data Protection
- **Password Storage:** Production Node server uses `scrypt` (`N=131072, r=8, p=1`) with per-user random salt and constant-time comparison. Cloudflare D1 accounts use PBKDF2-SHA256 (`100,000` iterations) with per-user random salt.
- **Session Cookies:** Stored as opaque 256-bit random tokens hashed with SHA-256 server-side, delivered via `HttpOnly`, `Secure`, `SameSite=Lax` cookies (`__Host-codnivo` on Cloudflare Pages).
- **CSRF & Request Hygiene:** All state-changing POST requests require `Content-Type: application/json`, the custom `X-Codnivo: 1` header, same-origin validation when an `Origin` header is present, and strict 12 KB payload limits.
- **Rate Limiting:** Auth, password reset, and AI tutor endpoints are rate-limited per hashed client IP in SQLite / D1 / Express.
- **Code Execution Safety:** C programs compile and execute inside an isolated browser Web Worker using WebAssembly Clang with a 12-second execution timeout. Arduino sketches run inside an in-browser JavaScript simulator — no user code is executed on the server.

## AI Tutor Privacy
- Do not submit passwords, keys, or personal data to Nivo AI.
- Chat payloads are capped at 900 characters per question and rate-limited.

## Reporting a Vulnerability
Please report security issues privately through GitHub Security Advisories at:
https://github.com/vuppurohith10-lab/codenivo/security/advisories/new

Include steps to reproduce, the affected URL/file, and expected impact.
