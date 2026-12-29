# Codnivo

**Learn programming and build 3D circuits in your browser.** Write a sketch, connect a virtual component and see how its input changes the program. You can start as a guest without a development board.

[Try the Arduino sandbox](https://codnivo.in/?page=compiler&track=arduino) · [Browse courses](https://codnivo.in/?page=library) · [Watch the 15-second demo](https://raw.githubusercontent.com/vuppurohith10-lab/codnivo/main/docs/media/codnivo-demo.mp4) · [Contribute](CONTRIBUTING.md)

[![The Arduino workbench running a sketch beside a 3D Uno, two LEDs, a dial and an LCD](docs/images/arduino.jpg)](https://codnivo.in/?page=compiler&track=arduino)

## Find a first contribution

You can help by teaching one concept, testing an edge case or improving the interface. Pick an unclaimed issue and leave a comment with your approach.

| If you enjoy… | Start here |
| --- | --- |
| Teaching electronics | [Walk a learner through a button press and a signal trace](https://github.com/vuppurohith10-lab/codnivo/issues/1) |
| Writing JavaScript tests | [Check quoted labels in the parts list CSV](https://github.com/vuppurohith10-lab/codnivo/issues/2) |
| Working with course data | [Protect saved checklists from duplicate lab IDs](https://github.com/vuppurohith10-lab/codnivo/issues/3) |
| React and accessibility | [Add keyboard navigation to the industry lab tabs](https://github.com/vuppurohith10-lab/codnivo/issues/4) |

[Open first issues](https://github.com/vuppurohith10-lab/codnivo/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22good%20first%20issue%22) · [Help wanted](https://github.com/vuppurohith10-lab/codnivo/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22help%20wanted%22) · [Suggest a change](https://github.com/vuppurohith10-lab/codnivo/issues/new/choose)

## Try the workbench

1. Open the [Arduino sandbox](https://codnivo.in/?page=compiler&track=arduino) and choose **Build with Nivo**.
2. Enter “Make a project with a TFT LCD and potentiometer”. Review the board, input pin and starting value, then choose **Create & Load Project**.
3. Press **Start**. Move the potentiometer and watch the reading change. Open **Signal inspector** to record the input or export a CSV.

The workbench models selected board behavior for learning. Signal traces sample the displayed state and can miss fast changes. Check the hardware documentation before wiring a physical circuit.

| Build a circuit | Inspect a signal |
| --- | --- |
| ![Component picker and a virtual Arduino circuit](docs/images/builder.jpg) | ![Captured A0 input as the potentiometer moves](docs/images/scope.jpg) |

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

## Community

[Contribution guide](CONTRIBUTING.md) · [Roadmap](ROADMAP.md) · [Contributors](CONTRIBUTORS.md) · [Code of conduct](CODE_OF_CONDUCT.md)

Report security concerns privately using the [security policy](SECURITY.md). Codnivo is available under the [ISC license](LICENSE).
