# Codnivo developer guide

[Project overview](../README.md) · [Contributing](../CONTRIBUTING.md) · [Security](../SECURITY.md)

Use Node 22.23 or later with npm. Run these commands from the repository root.

    npm ci
    npm run build
    npm start

Visit http://127.0.0.1:3000. Rebuild after frontend changes. The server reads .env on startup and serves the Clang assets directly from node_modules. Keep production dependencies installed. The first compilation loads about 29 MB, cached for subsequent runs. Input is supplied before running. File examples use temporary virtual storage. Stop interrupts the worker. Slow or infinite programs have a 12 second execution limit.

Visitors can study without an account. Guest progress, bookmarks and source edits use this browser's storage. New accounts inherit guest progress. Signed-in progress and bookmarks sync to SQLite. Editor drafts are browser-local and shared across users of the same browser profile. Avoid personal data in examples. The unified course has 157 core C lessons, 10 setup guides and 29 alternate examples. Optional local setup uses five shared VS Code guides, then three Windows guides or one macOS or Linux guide. The platform selector is stored on the device. Setup completion is tracked separately and does not affect the core percentage. Edit catalog.js to adjust the order and choose which example leads a topic. Edit notes.js for the simple explanations and keyword definitions, keyed by video timestamp in seconds. Keep the source IDs stable when editing course.js and advanced.js.

## My learning

Open [My learning](https://codnivo.in/?page=library&view=learning) to choose a weekly target of 1–7 days, follow a guided path and practice across nine tracks. A completed lesson or answered question counts once per local calendar day. Weeks start on Monday. Study goals, dates, selected path and review intervals are stored in this browser under the guest or account profile. Existing course progress and grades remain separate.

Practice prioritizes missed questions, then due reviews and studied topics. Correct answers advance through intervals of 1, 3, 7, 14 and 30 days. [Find lessons](https://codnivo.in/?page=library&view=find) supports keywords, track, completion and bookmark filters. After building, run `npm run test:learning` with Playwright Chromium installed.

## Sandbox projects

Select **Build with Nivo** in a sandbox and try “Make a project with a TFT LCD and potentiometer at 40% threshold 75%”. Review the target board, display, ADC input and timing before choosing **Create & Load Project**. From Python or C, hardware prompts open the selected board. On Pi 4 the ADC channel represents the potentiometer. Use **Start** or **Run** to execute. Switch projects or return to **Default workspace** using the project menu. Each project and its edits stay in this browser profile.

Try “Build and test a motion alarm on Pico”. Open Nivo to compare the simulated inputs and outputs. “Test my circuit” reruns the checks on a matching starter even when the visible simulator is idle. Each check runs a muted copy, finishes setup, applies three inputs between loop iterations and reads the outputs before the next delay. Changing code, wiring or projects cancels the check. This exercises simulated behaviour only. Raspberry Pi uses its separate Python runtime and supports live LED state verification.

For a custom refresh rate, try “Make a TFT and potentiometer project with a refresh interval of .5 seconds”. Nivo uses 500 ms and preserves other settings when you correct a value. For a single blinking LED, 1 Hz means 500 ms on and 500 ms off. Custom wizard settings and cloud suggestions require review.

Project setup uses local templates for recognized components and programs, including calculators, temperature converters and grade trackers. Other questions use the tutor. Lessons and assessments have no project creation controls.

The Python sandbox loads CPython via WebAssembly from the bundled Pi Lab assets on demand. Each run starts a fresh worker with temporary files and a 12-second execution limit. Enter input lines before running. Python lessons and PyQt5 previews use the course interpreter. Run `npm run test:sandbox-browser` after building with Playwright Chromium installed to check all six sandboxes.

## 3D electronics workbench

Open [Arduino Uno R3](https://codnivo.in/?page=compiler&track=arduino), [ESP32 DevKit V1](https://codnivo.in/?page=compiler&track=esp32), [Raspberry Pi Pico](https://codnivo.in/?page=compiler&track=pico) or [STM32 Nucleo](https://codnivo.in/?page=compiler&track=stm32). Each sandbox keeps the original saved sketch and part list. The six starter projects each have separate local drafts. Add or edit parts, start a sketch and drag the dial or hold a pushbutton on the scene. Use the controls beneath the scene for precise readings. Drag the grid to orbit, pinch or scroll to zoom, and press Escape to leave the expanded view.

Choose **Add component** to connect one part. **Build circuit** opens a temporary layout that can start empty or use the existing parts. Select a component, choose a free pin for each signal and press **Add to board**. Use the list to focus a module, reassign a pin or remove it. Undo and redo cover the last 40 edits. Cancel exits without saving the draft. Changing the circuit stops a running simulation.

**Apply circuit** keeps your sketch unless you opt in to **Generate starter sketch**. That option replaces the current sketch with an example for the selected pins. **Undo build** restores the previous parts and code until the next edit or page reload. Drafts stay in local browser storage. **Circuit JSON** downloads the wiring diagram, excluding sketch code.

The 3D workbench shows signal paths, common ground, logic power and a separate 5 V supply. Select a wire family to trace it. The guide and diagram export use the same connections in circuit.js. Refer to the lab notes and hardware documentation before assembling physical circuits. Sketch execution uses a teaching subset of Arduino C++. There is no firmware emulation, electrical solver or live network connection. Three.js loads near the viewport and draws only when the camera or a visible hardware state changes. Devices without WebGL retain the editor and live hardware controls.

Run `npm run build:pages` followed by `node tests/simulator-test.js` with Playwright Chromium installed to check all starter projects and responsive layouts. The Pages output caches fingerprinted assets under `/assets/` for one year. The HTML and account endpoints are excluded from that rule.

Use `npm run test:builder-browser` after building to exercise Arduino, ESP32, Pico and STM32 with local Chrome, including repeated redraws and loss-of-context checks. `TEST_BOARD=pico` restricts the run to one board. `npm run test:stress` uses 5,000 synthetic accounts, 100 concurrent flows and 12,000 local circuit builds. The timing excludes network and Cloudflare latency. The build loop tests circuit logic independently of GPU drawing.

## Raspberry Pi Pico

Open `/?page=pico&lab=0` for the first of 25 labs or `/syllabus/pico` for the 12-module outline. The course uses Arduino C++ for the original RP2040 Pico and Pico H. The built-in LED uses GP25 on these boards. See the [official pinout](https://www.raspberrypi.com/documentation/microcontrollers/pico-series.html) and [Arduino-Pico setup](https://arduino-pico.readthedocs.io/en/latest/install.html).

The browser interprets a subset of Arduino sketches. Sensor readings, timing and board details are simulated, and the buzzer is visual only. Use the Arduino IDE to compile and upload to a physical board. Read each lab's wiring notes before connecting anything. Pico bookmarks, quiz answers, lab progress and edits stay in this browser profile, including when signed in.

Edit `pico-course.js` and `technical-notes.js` together, keeping lab IDs stable. Use `npm run test:pico` for curriculum and simulator checks. Run `npm run build` followed by `npm run test:pico-browser` to verify navigation, quiz persistence and mobile layout in Chrome.

## Authentication

Copy .env.example to .env and restart after editing. Keep secrets out of source control. Email registration and passwords work locally without a provider. Registration does not confirm email ownership. Google accounts and password accounts are separate. If an email is already registered, use its original login method.

- For Google, create a Web application OAuth client, register the exact JavaScript origins you use, for example https://codnivo.in if that is your production domain, and set GOOGLE_CLIENT_ID. The backend verifies Google ID tokens and identifies users by sub. See [Google Identity](https://developers.google.com/identity/gsi/web/guides/verify-google-id-token).
- For email recovery, supply SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and an authorised SMTP_FROM sender. Use STARTTLS on 587 or TLS on 465. Verify delivery with a test mailbox. For private local testing only, set DEV_OTP=true without SMTP and read the code from the server terminal. Production disables console codes. Codes expire after 10 minutes or five attempts. Restarting the app invalidates pending codes. Sessions last seven days and are revoked on password reset.
- Store DB_PATH on a persistent local volume with restricted permissions and regular backups. The default is codnivo.sqlite. This is a single-server application. Do not place the database inside dist.

## Hosting your own deployment

The development build works on `localhost`, `127.0.0.1` and `[::1]`. The published project uses the exact HTTPS origin in [site-policy.js](../src/site-policy.js). Only the configured www alias redirects to it. A Pages preview, another port or a different domain displays an unofficial-site notice. Keep the [source offer and notices](../LICENSING.md) available.

For a self-hosted service, set `siteOrigin` to your own HTTPS origin without a trailing slash. Set `redirectOrigin` to an alias you control or `null` if you have none. Identify the operator, update branding, support links, canonical URLs, redirect rules, and the warning text for your deployment. Use your own source repository, Google client, keys, database and AI bindings. Rebuild the client and deploy the matching API code together. Register only exact origins you control with Google and isolate preview data from production. See [Google’s web client setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid).

Pages checks the request URL and browser origin metadata before dispatching any API handler. Public POST requests require a matching Origin. Production Node also rejects loopback destinations and requires the configured shared secret over HTTPS for the separate Pages account backend. Preserve the original Host in a trusted reverse proxy. Use `npm run test:cloud` for middleware checks and `npm run build && node tests/domain-browser.mjs` for a local Chrome simulation of multiple domains. The upstream tests expect Codnivo’s domains.

## Before public launch

Set NODE_ENV=production and supply PROGRESS_KEY as described below. Route your registered domain to your host with DNS and use an HTTPS reverse proxy on the same host to forward to 127.0.0.1:3000. Replace incoming X-Forwarded-For with the actual client IP. Serve all paths through that proxy. Keep .gz compiler files as raw gzip files without an extra Content-Encoding header. Verify HTTPS, sign-in, email delivery and database persistence on the host. Test expected concurrent traffic and tune rate limits and memory for scrypt. Add email confirmation before relying on verified student identities. The site has no payment or certificate features.

## Checks

Run npm test with GCC installed to compile and execute the trusted bundled examples with GCC and WebAssembly Clang. Never run user-submitted source through the native test runner. Run node tests/smoke.js after building for a headless browser check using Google Chrome on Linux and a temporary in-memory database. The test uses a local test code and no external providers.

References include [C language](https://en.cppreference.com/c/language), [Microsoft C/C++ setup](https://code.visualstudio.com/docs/cpp/config-mingw), [MSYS2](https://www.msys2.org/), [OWASP password storage](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) and [OWASP password recovery](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html).

## Unified C curriculum

The Lesson, Quiz and Coding tabs follow the same module. The primary example is listed first. Use the Example menu on a combined topic to view another program. The examples retain their original IDs for bookmarks, drafts and references. A completed alternate example counts once toward the merged lesson. The module keys are independent of the display order so that existing assessment scores still apply. Legacy account and guest progress converts when loaded.

The lesson quiz in practice.js offers immediate feedback. Run example opens an editable copy in the compiler. The Coding exercise button opens the graded work for the current module. Marking a lesson as read is independent of passing the required module exercises.

## Module assessments

Every module has four scored quiz questions with explanations and two required coding tasks. The Coding tab shows one question at a time, the compiler and the scoreboard. Each question has three tests. Output comparisons trim surrounding whitespace and normalize line endings. The program must exit successfully. The current attempt shows the percentage of passed tests. Previous best results are shown separately. Compilation errors, timeouts and output mismatches have suggestions in feedback.js. A failed compiler download does not grade the answer.

The module score combines the latest submitted quiz with the highest number of tests passed in a single attempt per task. The maximum is 10. Completing the module requires all core lessons, a submitted quiz and both coding tasks at 3/3. The course percentage counts one unit per core lesson and one per completed assessment. Learners can browse ahead and revisit any module.

Guests save their scores locally. Account scores sync through the progress endpoint. These are self-study scores. Code runs in a browser worker and the server validates the shape of the result. The server does not independently verify code or prevent changes to client-side scores. The module tests check results, not which algorithm was used. Run npm run test:assessments to test the supplied solutions against GCC and browser Clang.

Run node tests/review-check.js after building to check the merged course in Chromium. Run npm run smoke to check error feedback, partial scores, account saves and reloads.

## Welcome page and Cloudflare Pages

For the production Pages build, bind a dedicated Cloudflare D1 database as `CODNIVO_DB` and leave `ACCOUNT_ORIGIN` unset. Deploy with `npm run build:pages`, output `dist`, from the repository root. The Pages Function initializes its tables automatically. The cloud database is separate from local SQLite. Use a different binding for previews. Run `node tests/cloud-test.js` to exercise the handlers with in-memory SQLite and simulated email.

Optional D1 integrations use Pages runtime variables. For Google, register the public JavaScript origins and set `GOOGLE_CLIENT_ID`. For password recovery use a verified sender in `OTP_FROM` and encrypted secrets `RESEND_API_KEY` and `OTP_SECRET` (an independent random 32-byte value). Redeploy after changes. Test real delivery before advertising recovery.

The Node build serves the welcome page and account API together. For a split deployment, run the Node server behind HTTPS on a separate hostname with persistent SQLite storage. In the Cloudflare Pages project use the repository root, build command `npm run build:pages`, output directory `dist`, and configure the production Pages Function variable `ACCOUNT_ORIGIN` with the Node server's HTTPS origin. Set ACCOUNT_PROXY_SECRET to the same random secret on Pages and Node so that per-visitor rate limits work behind Caddy. Use a separate test backend for previews. Redeploy with the repository's `functions` directory included. A static upload of `dist` alone supports guest study only. Check that `/api/me` on the public site returns JSON, then test login, progress sync, logout and email delivery.

Register the public page origin with Google. Keep the Google client ID and SMTP settings on the Node server. Never put SMTP credentials in the client build. Google sign-in and email recovery need their respective providers. Account creation and email sign-in work with just the Node server.

See [Pages Functions routing](https://developers.cloudflare.com/pages/functions/routing/) and [Google Identity setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid).

## Course structure and Nivo

The six stages in src/courses/c/catalog.js cover 21 modules. Core lessons follow the sequence used for Next lesson, quizzes and course progress. The 10 operating system guides are optional. Capstone examples are in capstone.js. The course ordering draws on [CS50](https://cs50.harvard.edu/x/2026/) and [Beej’s Guide to C Programming](https://beej.us/guide/bgc/html/split/). Lessons include links to specific references.

The animated scene uses Three.js with one WebGL canvas at a time. The interface uses public/nivo.webp when WebGL cannot run, data saving is enabled or a reduced-motion preference is active. Use npm run render:studio after npm run build to regenerate the preview image with Chrome.

Nivo AI is available in lessons and standalone editors with Ctrl/⌘ K. It sends the question, track, lesson number, active section and up to four recent chat messages. The server selects relevant course examples and returns a lesson link. The learner can explicitly attach an editable preview containing code, diagnostics and virtual pin data. Common credential lines are filtered, but learners should check for sensitive details before sending. The attachment and its exchange are excluded from follow-up history. Clearing the conversation or changing lessons discards the in-memory chat.

Project settings live in the local starter. Inspecting the current editor, revising a known configuration and testing generated circuits use browser state. Nivo checks both the starter and its wiring before running an isolated input test. A cloud plan can only propose a supported recipe and up to four component changes. The review form validates the resulting circuit and creates a separate project.

Run `npm run test:nivo` for course, agent and five-board configuration checks. After `npm run build`, run `npm run test:agent-browser` for the browser workflow and `npm run test:nivo-pi` for the Pi Python workers. To exercise your own planner that accepts server-to-server requests with a local copy of the same build, set `TUTOR_URL` to its HTTPS tutor endpoint and run `node tests/nivo-cloud-browser.mjs --live`. The public codnivo.in API does not accept this originless Node relay. This optional check sends five synthetic requests, uses real inference quota and requires Chrome. Keep it out of unattended test runs.

Bind Cloudflare Workers AI as AI in Pages production for streamed responses. Pages uses a daily hashed IP key to limit requests to 12 per visitor IP per UTC day. When the model is unavailable, Nivo labels matching course notes. Node uses course notes by default. To enable AI on Node, configure TUTOR_URL with a separate HTTPS endpoint and set OFFLINE_TUTOR=false. Run `node tests/nivo-test.js` for retrieval and API checks and `npm run build:pages && node tests/nivo-browser.js` for browser tests with mocked AI. See [Cloudflare’s Pages bindings guide](https://developers.cloudflare.com/pages/functions/bindings/).

## Enable live password recovery

Choose the Cloudflare Pages project with the custom domain `codnivo.in` and the public address `codenivo.pages.dev`. Set the values on the Pages project under **Production**. The separate Worker only redirects visitors. It needs no email credentials.

1. In [Resend Domains](https://resend.com/domains), add `mail.codnivo.in`. In the DNS zone for `codnivo.in`, add the exact verification and sending records shown by Resend. Check the final hostnames to avoid repeating the domain suffix. Keep existing mail records. Wait for Resend to show Verified.
2. In [Resend API Keys](https://resend.com/api-keys), create a sending-only key restricted to the verified domain. Store the key directly in the Cloudflare Pages production settings as the encrypted secret `RESEND_API_KEY`.
3. In the same settings, add the text variable `OTP_FROM` with the value `Codnivo <no-reply@mail.codnivo.in>`. Use your verified domain if it differs.
4. Run `openssl rand -hex 32` locally and save the output as the encrypted secret `OTP_SECRET`. Keep it stable across deploys. Never commit either secret, put them in Vite variables or paste them into chat.
5. Save and retry the latest production deployment from Pages → Deployments. Leave the existing D1, Google and AI bindings intact.
6. Visit [the account status endpoint](https://codnivo.in/api/me) and check that `reset` is true. This confirms the settings are present. To verify delivery, use Forgot password on a password account you control, enter the six-digit code within ten minutes, then sign in with the new password. Google accounts use Google recovery.

If no message arrives, check the Resend email logs and Pages Functions logs. The app gives a generic response for unknown addresses. A 403 from Resend can indicate sender or key restrictions. Inspect the provider error before changing DNS. Failed sends invalidate the corresponding code.

The independent Workers Builds target uses `wrangler.toml` and `deploy/redirect.js` to route browser visits to https://codnivo.in. Keep the custom domain on Pages. The Pages deployment uses `npm run build:pages` and `dist` with dashboard-managed bindings. The Worker uses `npx wrangler deploy` from the repository root.

See [Cloudflare Pages bindings](https://developers.cloudflare.com/pages/functions/bindings/) and [Resend domain verification](https://resend.com/docs/dashboard/domains/introduction).

## Encrypted progress and capacity checks

Production requires a server-only `PROGRESS_KEY` containing 32 cryptographically random bytes encoded in standard base64. Use a Cloudflare Pages production secret or inject it into Node from your secret manager. Keep a separate protected recovery copy and include key recovery in restore drills. Never prefix a secret with `VITE_`. The Pages build checks browser assets for known server settings and available secret values. This check supplements careful secret management.

Each signed-in C course progress record uses AES-256-GCM with a new random nonce and an account-bound authentication tag. Earlier records migrate when the account is read or saved. The app needs the key to serve progress. Use the encrypted-record-aware version of the app for rollbacks. To rotate, first retain the old value as `PROGRESS_PREVIOUS_KEY`, provision the new `PROGRESS_KEY` and redeploy. Retain the previous key while rows or backups depend on it. Only one previous key is accepted at a time. Local development without a configured key uses an owner-only file beside the SQLite database or an ephemeral key for memory-only tests. Keep keys out of database backups.

Run `npm run test:capacity` to exercise 1,000 synthetic registered accounts with 25 concurrent flows against the Pages code and a local SQLite adapter. This covers session lookup, encrypted saves, reloads and key rotation. It does not benchmark the production network, D1 quotas, password hashing, external AI, or email services. Run `npm run build:pages` before `npm run test:panels` to check the UI with Playwright Chromium.
