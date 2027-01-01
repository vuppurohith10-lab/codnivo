# Codnivo Security Policy

## Reporting a Vulnerability
If you discover a security vulnerability in Codnivo (`https://codnivo.in`), please report it privately to **vuppurohith10@gmail.com** (also listed at `https://codnivo.in/.well-known/security.txt`).

Include:
- Affected URL or endpoint
- Minimal reproduction steps using your own test account
- Expected vs actual impact (with secrets/tokens redacted)

We aim to acknowledge reports within 48 hours and remediate verified issues promptly.

Choose **Sign out everywhere** in the account menu to revoke active learner sessions.

## Impersonation and unofficial sites

Check the complete address in your browser before signing in. The official service is [https://codnivo.in](https://codnivo.in). A similar name, logo or HTTPS icon alone cannot identify the operator. Access to the LMS is free. Send suspicious domains and redacted screenshots to the private contact above.

The application, administrator console, Pi simulator and generated guides check the deployment origin. An unchanged build on another public domain shows an address warning. The source and license page remains available. The official API separately rejects unrecognized destinations and foreign browser requests before accessing account data or AI. The public POST routes require a matching Origin.

The warning is a safeguard for visitors to unmodified copies. Open-source forks can change it. A server can relay requests or supply its own headers, so the origin checks complement session checks, rate limits and Google identity verification. They cannot prevent independent hosting, impersonation, or every automated request. See [deployment guidance](docs/developer-guide.md#hosting-your-own-deployment).

## What the site protects

- The main site uses HTTPS, one year of HSTS, an approved script allowlist (`'self'`, `'wasm-unsafe-eval'`, Google Sign-In and Cloudflare Insights), frame blocking, no MIME sniffing, origin separation and a restrictive referrer policy — with zero inline scripts and no root `sw.js`. See [live checks](https://codnivo.in/security).
- The camera policy permits same-origin use. The Pi simulator requests video after a learner action. The browser controls permission. Microphone, screen capture, location and USB access are disabled. Account APIs and the security page block camera access.
- The Pi lab uses COOP and COEP when opened as a top-level document. Embedded mode can also use WebAssembly JSPI. The Python worker has a separate script policy for Pyodide. The main page and simulator documents disallow JavaScript eval.
- The server uses scrypt locally and PBKDF2-SHA256 in Cloudflare Functions. Production session cookies use HttpOnly, Secure and SameSite=Lax. The server stores SHA-256 token digests.
- Signed-in C progress is encrypted at rest with AES-256-GCM. Other track progress, project drafts and practice history use browser storage. Avoid using shared browser profiles for private work.
- Account and tutor POST handlers enforce same-origin requests, JSON, a custom request header, body size limits and rate limits. Private API responses are marked no-store.
- Email resets remain disabled until the email service is configured. Keep secrets out of source control, screenshots and reports.

Pages applies the static policy in `scripts/build-pages.mjs`. The separate `functions/api/_middleware.js` applies a restrictive policy and private no-store caching to account and tutor responses, including streamed replies.

## Saved progress

Signed-in C course progress is encrypted on the server with AES-256-GCM and a fresh random nonce per write. The account ID is authenticated with the record. Legacy rows migrate on access. Passwords remain one-way hashes. Email addresses and display names are needed for account lookup and display. Guest progress, board-course progress and editor drafts use browser storage and are outside this encryption boundary.

## AI Tutor Privacy
- Code, diagnostics and virtual wiring are only shared through an editable attachment preview or text the learner submits. Attached exchanges are excluded from subsequent message history.
- Do not submit passwords, keys, or personal data to Nivo AI.
- Chat payloads are capped at 900 characters per question and rate-limited. The client and tutor endpoint reject common credential patterns. Pattern matching cannot detect every sensitive value.
- Only direct sandbox requests can launch approved local presets. Custom projects require a review step. Cloudflare Workers AI can propose a recipe or edits to the current circuit, with up to four component changes. The server and client validate the allowed operations and reject extra fields. Only the client reads project settings and generates the starter. Model output is never evaluated as code.
- Local inspections and project settings are excluded from uploaded chat history. Automatic circuit tests use a second, muted runtime with regenerated code and matching wiring. An edited draft is never executed by this check.
- Run permission is scoped to a new project in memory and consumed once. The Pi frame checks the origin, parent window, project ID and starter code. Camera projects cannot start through that channel. Saved projects and lesson links cannot replay a run.
- Run `npm run test:nivo` and, after building, `npm run test:agent-browser` to check course coverage, template restrictions and simulated execution.

## Verification and renewal

Run `npm run test:cloud` and `npm run test:pages` to check validation and session revocation locally. After a build, `node tests/security-browser.js` tests the dashboard, including missing headers and interrupted requests. The local HTTP server intentionally fails the HTTPS check. For an anonymous production check, run `node tests/security-browser.js --live`.

Review the reporting address and renew `public/.well-known/security.txt` before 15 December 2027. Follow [RFC 9116](https://www.rfc-editor.org/rfc/rfc9116.html#section-2.5.5) when updating the expiry.

## Owner dashboard

[Admin](https://codnivo.in/admin) is a read-only Cloudflare Pages dashboard for the native D1 deployment. The sign-in screen is public. Every dashboard request requires a separate owner session. An ordinary site login can show the owner a shortcut but cannot authorize a dashboard request. The standalone Node server and preview hosts do not grant access.

Configure a single Gmail address as the production Pages secret `ADMIN_GOOGLE_EMAIL`. Access also requires the existing Google web client and the canonical HTTPS origin. Changing or removing the setting and deploying invalidates access under that deployment. Google sign-in checks the signature, issuer, audience, token age, verified address and a browser-bound nonce. The independent Secure, HttpOnly, SameSite=Strict cookie expires in 15 minutes. The database retains a token digest and consumed nonce. Sign out of admin when finished, particularly on a shared device.

The overview returns totals and configuration flags only. Session counts exclude expired and revoked learner sessions. Nivo AI counts come from daily UTC rate-limit counters and include attempts over quota. They do not measure successful responses or billing. Admin sign-in does not create a learner account.

Use `node tests/admin-test.js` for isolated account and authorization checks. After building, `node tests/admin-browser.js` exercises the interface with test figures. `node tests/admin-browser.js --live` only checks the public sign-in screen and denial of anonymous access.
