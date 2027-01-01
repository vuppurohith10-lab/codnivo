# Codnivo

Codnivo is an open-source platform for learning embedded systems and programming. Choose a board, build a 3D circuit and run code in your browser. You can start as a guest without buying hardware.

[Browse courses](https://codnivo.in/?page=library) · [Contribute](CONTRIBUTING.md) · [Engineering roadmap](ROADMAP.md) · [Community](https://www.reddit.com/r/Codnivo/)

## Choose a simulator

| Open a 3D sandbox | Try a short exercise in Notes | Course |
| --- | --- | --- |
| **[Arduino Uno R3](https://codnivo.in/?page=compiler&track=arduino)** | [Read a button on D2](https://codnivo.in/?page=arduino&lab=3&tab=notes) | [37 labs](https://codnivo.in/syllabus/arduino) |
| **[ESP32 DevKit V1](https://codnivo.in/?page=compiler&track=esp32)** | [Scale a 12-bit sensor reading](https://codnivo.in/?page=esp32&lab=4&tab=notes) | [26 labs](https://codnivo.in/syllabus/esp32) |
| **[Raspberry Pi Pico](https://codnivo.in/?page=compiler&track=pico)** | [Compare 10-bit and 12-bit ADC readings](https://codnivo.in/?page=pico&lab=4&tab=notes) | [25 labs](https://codnivo.in/syllabus/pico) |
| **[STM32 Nucleo-F401RE](https://codnivo.in/?page=compiler&track=stm32)** | [Calculate a DMA buffer deadline](https://codnivo.in/?page=stm32&lab=15&tab=notes) | [20 labs](https://codnivo.in/syllabus/stm32) |
| **[Raspberry Pi 4](https://codnivo.in/?page=compiler&track=rpi)** | [Find main.py in the Pi terminal](https://codnivo.in/?page=rpi&lesson=0&tab=notes) | [26 labs](https://codnivo.in/syllabus/rpi) |

| Arduino Uno R3 | ESP32 DevKit V1 |
| --- | --- |
| [![Arduino Uno R3 with a wired breadboard](docs/images/bench-arduino.jpg)](https://codnivo.in/?page=compiler&track=arduino) | [![ESP32 DevKit V1 with a wired breadboard](docs/images/bench-esp32.jpg)](https://codnivo.in/?page=compiler&track=esp32) |
| **Raspberry Pi Pico** | **STM32 Nucleo-F401RE** |
| [![Raspberry Pi Pico with a wired breadboard](docs/images/bench-pico.jpg)](https://codnivo.in/?page=compiler&track=pico) | [![STM32 Nucleo-F401RE with a wired breadboard](docs/images/bench-stm32.jpg)](https://codnivo.in/?page=compiler&track=stm32) |
| **Raspberry Pi 4** | **Build circuit** |
| [![Raspberry Pi 4 with a wired breadboard](docs/images/bench-rpi.jpg)](https://codnivo.in/?page=compiler&track=rpi) | [![Build circuit with a TFT, potentiometer and LED](docs/images/build-circuit.jpg)](https://codnivo.in/?page=compiler&track=arduino) |

## From input to output

- **Arduino, ESP32, Pico and STM32** — Open **Build circuit**, choose a component, select a compatible pin and choose **Add to board**. Tap the part to inspect its sockets. Apply the circuit and press **Start**. Try the [first signal experiment](docs/first-signal.md) to record a button press and export a CSV.
- **Raspberry Pi 4** — Choose a Python example, run it and inspect the virtual peripherals. Open **Pi Screen** and choose **Terminal**. Try `help`, `pwd` and `ls`. The Pi preview implements selected commands. Select **Linux** to boot a temporary Alpine x86 guest. Choose **Processes** and **Run Bash** for the [process ID exercise](https://codnivo.in/?page=rpi&lesson=7&tab=notes). The guest has no network. Stop Python, select **Blink a wired LED**, press **Run Bash** and switch to **Watch in 3D**. Each run samples inputs into `~/gpio.tsv`. The simulator adds `gpio_read PIN` to read that initial sample and `gpio_write PIN 0|1` to update a wired virtual LED using BCM numbers. The `leds` and `buttons` arrays contain the attached pins. **Save .sh** exports the editable script. The GPIO helpers require Codnivo’s Pi lab. Guest files are temporary. See [source and licenses](apps/pi-lab/public/linux/NOTICE.txt).
- **Build with Nivo** — In a sandbox, enter “Make a red LED blink every 500 ms”. The agent opens a new local project and watches for both pin states. Try “Make it faster” or “Switch it to ESP32”. Use **Undo switch** to return to your prior draft. The new project stays in the selector.
- **Project presets** — Try “Build and run a weather station” on a board, “Build and run a grade tracker” in C or Python, or “Build and run a branch and merge project” in Git. Leave out “and run” to review the defaults. A custom TFT and potentiometer request opens a form for component values. Cloud suggestions always require review.
- **Follow-up changes** — From a new blink project, try “Add a button and make it green”, then **Create & run**. Try “Replace the button with a potentiometer and set the threshold to 60%”. Use “Inspect my project” to see connections and the last result locally. Settings survive reloads. Changes generate a fresh starter in a separate copy. Manual edits remain in the original.
- **Checking a result** — Try “Build and test a parking alarm on ESP32”. Open **Build with Nivo** again to compare three distances with the observed buzzer output. Ask “Set the threshold to 40 cm” to review a new version, or “Test my circuit” to repeat the checks without starting the visible simulation. Arduino, ESP32, Pico and STM32 also support motion alarms, night lights, weather stations, button lights, servo dials and dial displays. In Python, try “Build and run a calculator” then “Try 36 / 4”. A verified output means that sample matched the expected value. To see a correction, try “Try 36 / 0” and ask “Fix it”.
- **Course coaching** — Expand **Module challenge** for a basic concept, lesson exercise, prediction and field test. Ask Nivo about the test in the current lesson. Course chat cannot start a project.

The simulators model selected APIs and devices. Timing, electrical behavior and peripheral support can differ from hardware. Check the board documentation before connecting physical parts.

## Learn the firmware behind a circuit

Follow [Embedded systems · GPIO to Linux](docs/embedded.md) through 31 steps. Start with a [status byte](https://codnivo.in/?lesson=94&tab=notes), follow a [pointer through sensor readings](https://codnivo.in/?lesson=139&tab=notes), then [decode a three-byte packet](https://codnivo.in/?lesson=46&tab=notes). Predict each result before opening **Check your answer**. Finish by [reviewing a staged firmware change](https://codnivo.in/?page=git&lesson=10&tab=notes).

## Find a first contribution

You can help by teaching one concept, testing an edge case or improving the interface. Embedded engineers can [submit a lesson correction](https://github.com/vuppurohith10-lab/codnivo/issues/new?template=lesson.yml) with a small example, expected output and a public source. No frontend setup is required. Check for linked pull requests before taking an issue.

| If you enjoy… | Start here |
| --- | --- |
| Teaching electronics | [Propose a hands-on lesson](https://github.com/vuppurohith10-lab/codnivo/issues/new?template=proposal.yml) |
| Hardware testing | Use the [five-board comparison log](docs/hardware-comparison.md) |
| Raspberry Pi | [Compare GPIO snapshots with hardware](https://github.com/vuppurohith10-lab/codnivo/issues/27) |
| Embedded Linux | [Test a phone](https://github.com/vuppurohith10-lab/codnivo/issues/26) |
| I²C drivers | [Model a register read](https://github.com/vuppurohith10-lab/codnivo/issues/25) |
| Accessibility | [Test the builder with a screen reader](https://github.com/vuppurohith10-lab/codnivo/issues/13) |

[Open first issues](https://github.com/vuppurohith10-lab/codnivo/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22) · [Help wanted](https://github.com/vuppurohith10-lab/codnivo/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22help%20wanted%22) · [Suggest a change](https://github.com/vuppurohith10-lab/codnivo/issues/new/choose)

## Explore the courses

The nine tracks cover **473 lessons and labs across 116 modules**, plus 22 industry labs.

- **Software** · [C](https://codnivo.in/syllabus/c), [Python](https://codnivo.in/syllabus/python), [Java](https://codnivo.in/syllabus/java) and [Git](https://codnivo.in/syllabus/git)
- **Hardware** · [Arduino](https://codnivo.in/syllabus/arduino), [ESP32](https://codnivo.in/syllabus/esp32), [Pico](https://codnivo.in/syllabus/pico), [STM32](https://codnivo.in/syllabus/stm32) and [Raspberry Pi 4](https://codnivo.in/syllabus/rpi)

## Run locally

Use Node.js 22.23 or later and npm. Guest lessons, local project templates and the simulators work without cloud credentials.

```sh
git clone https://github.com/vuppurohith10-lab/codnivo.git
cd codnivo
npm ci
npm run build
npm start
```

Visit [localhost on port 3000](http://127.0.0.1:3000). Rebuild after frontend changes. The [developer guide](docs/developer-guide.md) covers the local server, accounts, course structure and Cloudflare deployment.

## Official site and independent hosting

Check the address bar for [codnivo.in](https://codnivo.in/) before signing in. All courses, labs and simulators are free. [Report suspected impersonation privately](https://codnivo.in/security#report).

Local development works on loopback. Copies on other domains show a warning until the operator configures an independent site. See [hosting your own deployment](docs/developer-guide.md#hosting-your-own-deployment).

## Community

[Contribution guide](CONTRIBUTING.md) · [Roadmap](ROADMAP.md) · [Contributors](CONTRIBUTORS.md) · [Code of conduct](CODE_OF_CONDUCT.md)

[Watch the original Arduino demo](https://raw.githubusercontent.com/vuppurohith10-lab/codnivo/main/docs/media/codnivo-demo.mp4) · [Ask the community](https://www.reddit.com/r/Codnivo/)

Report security concerns privately using the [security policy](SECURITY.md).

The public core is licensed under [AGPL v3 only](LICENSE). You can still run it locally, contribute and host it. Modified network deployments must offer users the corresponding source. Earlier ISC permissions and separate third-party licenses remain in place. See [licensing, source and brand guidance](LICENSING.md).

Community development stays public. The core runs without private services or a paid subscription. Share ideas in [GitHub Discussions](https://github.com/vuppurohith10-lab/codnivo/discussions).
