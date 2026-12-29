# Codnivo engineering roadmap

This is a triage snapshot for contributors. The [issue tracker](https://github.com/vuppurohith10-lab/codnivo/issues) has current status and acceptance checks. Start with reproducible defects. Proposals and experiments have no committed release date.

## Next tests and features

- [#25](https://github.com/vuppurohith10-lab/codnivo/issues/25) BME280 register reads
- [#26](https://github.com/vuppurohith10-lab/codnivo/issues/26) Android and iOS guest measurements
- [#27](https://github.com/vuppurohith10-lab/codnivo/issues/27) GPIO trace validation

See [the embedded lab guide](docs/embedded.md) and [benchmark results](docs/embedded-validation.md). The entries below include work already delivered. Follow each issue for its current status.

## Simulator fixes

- [#6](https://github.com/vuppurohith10-lab/codnivo/issues/6) STM32 combined GPIO writes and toggles
- [#7](https://github.com/vuppurohith10-lab/codnivo/issues/7) ESP32 input scaling after a resolution change
- [#8](https://github.com/vuppurohith10-lab/codnivo/issues/8) ESP32 analog pins missing from the runtime
- [#9](https://github.com/vuppurohith10-lab/codnivo/issues/9) False acknowledgments on an empty I²C bus
- [#10](https://github.com/vuppurohith10-lab/codnivo/issues/10) Duplicate I²C addresses in the builder
- [#11](https://github.com/vuppurohith10-lab/codnivo/issues/11) Pi terminal output cut off after 14 lines

## Testing and usability

- [#12](https://github.com/vuppurohith10-lab/codnivo/issues/12) Measure rendering stalls during camera motion
- [#13](https://github.com/vuppurohith10-lab/codnivo/issues/13) Keyboard and screen-reader coverage for Build circuit
- [#19](https://github.com/vuppurohith10-lab/codnivo/issues/19) Compare a simulator trace with a real board
- [#24](https://github.com/vuppurohith10-lab/codnivo/issues/24) Validate manual and Nivo-generated projects against the same board rules
- [#1](https://github.com/vuppurohith10-lab/codnivo/issues/1) First Arduino signal experiment
- [#2](https://github.com/vuppurohith10-lab/codnivo/issues/2) CSV quoting regression test
- [#3](https://github.com/vuppurohith10-lab/codnivo/issues/3) Independent checklist keys
- [#4](https://github.com/vuppurohith10-lab/codnivo/issues/4) Keyboard navigation for industry labs

## Course and community proposals

- [#14](https://github.com/vuppurohith10-lab/codnivo/issues/14) Pico scheduling versus two independent cores
- [#15](https://github.com/vuppurohith10-lab/codnivo/issues/15) Bash, process lifetimes and the user–kernel boundary
- [#17](https://github.com/vuppurohith10-lab/codnivo/issues/17) Follow a Yocto recipe into an image
- [#20](https://github.com/vuppurohith10-lab/codnivo/issues/20) Debug a firmware event queue in C
- [#21](https://github.com/vuppurohith10-lab/codnivo/issues/21) Propose a new lesson without frontend setup
- [#22](https://github.com/vuppurohith10-lab/codnivo/issues/22) Searchable questions and answers by board
- [#23](https://github.com/vuppurohith10-lab/codnivo/issues/23) Explore binary, hexadecimal and byte order

## Simulator experiments

- [#16](https://github.com/vuppurohith10-lab/codnivo/issues/16) Isolated Linux guest feasibility and resource limits
- [#18](https://github.com/vuppurohith10-lab/codnivo/issues/18) DC circuit solver starting with a voltage divider

See [Contributing](CONTRIBUTING.md) for setup and review. Report sensitive findings privately through [SECURITY.md](SECURITY.md).
