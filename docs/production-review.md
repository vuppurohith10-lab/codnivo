# Codnivo release review

## Design plugins

The [GitHub repository search](https://github.com/search?q=threejs+skills+in%3Aname%2Cdescription&type=repositories&s=stars&o=desc) on 28 December 2026 ranked repositories that mention both Three.js (threejs) and skills in their name or description. Counts change. The three leading results provided MIT-licensed guidance. Stars measure interest, not code quality.

| Source and revision | Stars | Local Codex plugin | Selected guidance |
| --- | ---: | --- | --- |
| [CloudAI-X/threejs-skills](https://github.com/CloudAI-X/threejs-skills/tree/9dd1234d3a3bbc23be6d0d46bce63c2962b940c6) | 5,785 | threejs-design | Performance, lighting and interaction |
| [majidmanzarpour/threejs-game-skills](https://github.com/majidmanzarpour/threejs-game-skills/tree/def2d5b2525bde4cfc1a4f4be33049f7a09c60c9) | 4,072 | threejs-profiler | Debugging and profiling |
| [scottstts/Threejs-Awesome-Graphics-Agent-Skills](https://github.com/scottstts/Threejs-Awesome-Graphics-Agent-Skills/tree/9384ecd3073733427b21748eb07d10b288142392) | 1,221 | threejs-composition | Camera direction, exposure and color grading |

The local codnivo-design marketplace packages Markdown and license files. It excludes upstream executables, hooks and installers. Visitors receive no new third-party runtime or tracking script.

## Curriculum and workbench decisions

| Reference | What to check in Codnivo |
| --- | --- |
| [Git book](https://git-scm.com/book/en/v2), [GitHub Skills](https://skills.github.com/) | Stage, commit, inspect, branch, merge, resolve conflicts and prepare a pull request. The terminal runs a local teaching model. |
| [Dev.java](https://dev.java/learn/) | Progress from expressions through objects, collections and concurrency. Each lesson has a prediction and a downloadable JDK 21 program. The in-browser interpreter handles a subset. Run `node tests/java-jdk.js` with JDK 21 or later to check the 71 trusted fixtures. |
| [ST Nucleo-F401RE](https://www.st.com/en/evaluation-tools/nucleo-f401re.html) | From GPIO and USART through ADC and PWM to a combined monitor. The 20 labs simulate selected HAL calls. Pin maps and timing are educational models. Use the manufacturer schematics and CubeIDE before hardware deployment. |
| [Arduino examples](https://docs.arduino.cc/built-in-examples/), [Espressif](https://docs.espressif.com/projects/arduino-esp32/en/latest/), [Raspberry Pi Pico](https://www.raspberrypi.com/documentation/microcontrollers/pico-series.html) | Keep board-specific pin ranges and ADC scales. Reject GPIO conflicts while allowing multiple peripherals on supported shared buses. |
| [Raspberry Pi camera](https://www.raspberrypi.com/documentation/computers/camera_software.html), [MDN getUserMedia](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) | Request video only on a user action. Handle refusal, cancellation and late permission grants. Engines without JSPI may need the top-level isolated simulator. Browser and OS permission decisions remain authoritative. |
| [Proteus VSM](https://www.labcenter.com/simulation/), [Tinkercad Circuits](https://www.tinkercad.com/circuits) | Compare the edit, wire, run and observe workflow. Exercise pin selection, signal/ground/power tracing, board-specific templates, real-time controls, serial output and undo. Codnivo does not simulate analog circuit physics or arbitrary compiled firmware. |
| [OWASP HTTP headers](https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html), [Cloudflare Pages headers](https://developers.cloudflare.com/pages/configuration/headers/) | Check the static site, isolated Pi lab and account functions independently. The public status page reports observable controls. It is not a certificate or a penetration test. |

## Verification

- `npm run test:stress` exercises local disposable accounts and circuit builds. The release run used 5,000 accounts, 100 concurrent flows and 15,000 successful requests, with 44.6 ms p95. It also generated 12,000 circuit builds and 69,723 terminal mappings. The results describe this machine and fixture workload only.
- `node tests/tracks-browser.js` exercises the mobile dashboard and the three added tracks. Set BROWSER to firefox or webkit for Playwright engines. `npm run test:camera` uses synthetic video on Chrome. `npm run test:builder-browser` covers all four microcontroller boards.
- Compare direct dashboard visits with the login route. A dashboard visit should load neither a sign-in canvas nor the 3D studio module. GPU timing from software rendering differs from a physical phone or laptop.
