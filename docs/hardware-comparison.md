# Compare a button on five boards

Copy a row into your issue and fill in the exact board revision, code or permalink, wiring and input sequence. A simulator result is a prediction about hardware until you measure the board. Use the board's own pin diagram and voltage limits.

| Board / revision | Numbering | Code | Wiring | Input | Expected | Simulator | Hardware |
| --- | --- | --- | --- | --- | --- | --- | --- |
| [Uno R3](https://docs.arduino.cc/hardware/uno-rev3/) model, physical revision unknown | digital D2 | default sandbox sketch | D2 pull-up, switch to GND | idle 500 ms, hold 420 ms, release | 1 → 0 → 1 | observed two edges, range 0–1 | unknown |
| ESP32 / unknown | GPIO | unknown | unknown | one press and release | unknown | unknown | unknown |
| Pico / unknown | GP number | unknown | unknown | one press and release | unknown | unknown | unknown |
| Nucleo-F401RE / unknown | port and bit | unknown | unknown | one press and release | unknown | unknown | unknown |
| Pi 4 / unknown | BCM and physical header position | unknown | unknown | one press and release | unknown | unknown | unknown |

Repeat the [Uno capture](first-signal.md). Record input mode, sample period and whether the hardware debounces the switch. Compare stable levels before edge counts. Mechanical bounce can give extra edges. For a repeatable difference, [report one board and one behavior](https://github.com/vuppurohith10-lab/codnivo/issues/new?template=bug.yml) with the smallest sketch, capture and steps. Remove private paths, identifiers and credentials.
