# Embedded lab validation

## Pi guest

Local production build with Chrome on an Intel Iris Xe laptop. The Pi Screen preview handles a fixed command list and shares the existing React app. It made zero requests for guest images before Linux was selected. The opt-in guest downloads about 11.5 MiB of uncompressed BIOS, kernel, initramfs and WebAssembly files plus terminal and worker scripts. Light allocates 128 MiB of guest RAM and Medium allocates 256 MiB. Browser, emulator and graphics memory are additional. Running a guest costs CPU even at the prompt. Hiding the browser tab requests a pause. Inside the Pi workbench, running commands continue in 3D View and an idle guest pauses when Linux is hidden.

A desktop cold start took 10.49 s. The 390 × 844 touch preset at DPR 2 took 10.41 s and 9.28 s on separate runs. These measurements include local asset fetch and boot to the first Bash prompt. They do not predict startup over cellular data or a phone's memory limits. Test with `npm run build`, then `npm run test:linux` and `PHONE=1 npm run test:linux`.

A worker boots a fresh x86 guest in memory. No host shell, disk mount, network relay or account data is passed into Linux. Run Bash copies the current script and numeric GPIO snapshot through a serial console. Only attached virtual LEDs accept output while Python is stopped. Guest files survive tab changes within the workbench. Run `npm run test:pi-bash` to check script input, export and simulated LED control. Ctrl+C interrupted a busy loop and Reset VM cleared a test file. On failure use Pi Screen or [the worked transcript](embedded.md). The emulator and terminal are separately licensed browser dependencies. Linux and BusyBox use GPLv2 and Bash uses GPLv3 or later. See the [notices](../apps/pi-lab/public/linux/NOTICE.txt) and [corresponding source release](https://github.com/vuppurohith10-lab/codnivo/releases/tag/linux-guest-v1).

## ESP32 orbit

Run `PAIRS=5 TRACKS=esp32 node tests/frame-browser.js` after building. Chrome 159.0.8154.112 in the foreground on AC power, ANGLE Mesa Intel Iris Xe ADL GT2, 60 Hz baseline. Standard running ESP32 circuit, 51 draw calls. Each pair uses a fresh browser context and repeats navigation in that context. OS caches remain warm. Other automated browser suites were stopped for the trace. Desktop background activity was uncontrolled.

Each run rotates the camera for 2.5 seconds using the same sinusoidal pointer motion. Laptop viewport 1366 × 780, canvas 808 × 444. Mobile is a 390 × 820 touch preset, DPR 3, canvas 547 × 540, on the same laptop. Frames count WebGL color clears. P95 measures animation callback intervals in ms. Long tasks exclude page load. Polls count unsignaled GPU fences, which can occur more than once per frame. Recovery measures time to the first callback at the starting canvas width after release, not physical display latency.

| Preset | Run | Frames | FPS | P95 ms | Long tasks | Pending polls | Recovery ms |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| laptop | 1 cold | 89 | 36 | 33.3 | 0 | 95 | 11 |
| laptop | 1 warm | 67 | 27 | 33.4 | 0 | 112 | 16 |
| mobile | 1 cold | 150 | 60 | 16.8 | 0 | 0 | 17 |
| mobile | 1 warm | 150 | 60 | 16.8 | 0 | 0 | 17 |
| laptop | 2 cold | 150 | 60 | 16.8 | 0 | 0 | 17 |
| laptop | 2 warm | 140 | 56 | 16.8 | 0 | 16 | 12 |
| mobile | 2 cold | 150 | 60 | 16.8 | 0 | 0 | 16 |
| mobile | 2 warm | 150 | 60 | 16.8 | 0 | 0 | 17 |
| laptop | 3 cold | 140 | 56 | 16.8 | 0 | 19 | 10 |
| laptop | 3 warm | 58 | 23 | 33.4 | 0 | 125 | 14 |
| mobile | 3 cold | 66 | 26 | 33.4 | 0 | 134 | 24 |
| mobile | 3 warm | 47 | 19 | 57.3 | 0 | 95 | 10 |
| laptop | 4 cold | 79 | 31 | 33.4 | 0 | 123 | 21 |
| laptop | 4 warm | 101 | 40 | 21.3 | 0 | 75 | 18 |
| mobile | 4 cold | 124 | 49 | 19.6 | 0 | 111 | 17 |
| mobile | 4 warm | 56 | 22 | 66.6 | 0 | 100 | 17 |
| laptop | 5 cold | 84 | 34 | 16.7 | 0 | 145 | 17 |
| laptop | 5 warm | 97 | 39 | 33.3 | 0 | 140 | 17 |
| mobile | 5 cold | 150 | 60 | 16.8 | 0 | 0 | 17 |
| mobile | 5 warm | 150 | 60 | 16.8 | 0 | 0 | 17 |

Laptop pair 5 cold produced 84 renders despite a 16.7 ms callback P95, 145 pending polls and no long task during the orbit. The renderer defers new draws when two GPU submissions are outstanding. That explains how smooth callbacks can coexist with visibly slower drawing. Startup long tasks are recorded separately by the script. The evidence supports profiling GPU time before reducing scene detail. This change leaves scene detail intact.

## Builder checks

`node tests/builder-browser.js` exercises Enter activation for adding parts, moving a bank, selecting the LED, inspecting ground, undoing, rewiring and applying. It checks focus after removal across Arduino, ESP32, Pico and STM32, including 390 px. A human screen-reader check remains open in [#13](https://github.com/vuppurohith10-lab/codnivo/issues/13). The local stress run checked 12,000 circuit builds and 69,723 terminal mappings. These are local solver operations, not concurrent users.
