// The guest receives numeric BCM identifiers only. A script cannot add a
// device, change the wiring or access physical GPIO on the host.
export function pinList(parts, kind) {
  return [
    ...new Set(
      parts
        .filter(
          (p) =>
            p.kind === kind &&
            Number.isInteger(p.pin) &&
            p.pin >= 0 &&
            p.pin <= 27,
        )
        .map((p) => p.pin),
    ),
  ];
}

export function withPins(script, leds, buttons) {
  return `# Codnivo simulator helpers. gpio_read samples the start of this run.
leds=(${leds.join(" ")})
buttons=(${buttons.join(" ")})
gpio_read() {
  local p v
  while read -r p v; do
    if [[ $p == "$1" ]]; then echo "$v"; return 0; fi
  done < "$HOME/gpio.tsv"
  echo "No sample on BCM $1" >&2
  return 1
}
gpio_write() {
  local p
  if [[ $2 != 0 && $2 != 1 ]]; then echo "Use 0 or 1" >&2; return 2; fi
  for p in "\${leds[@]}"; do
    if [[ $1 == "$p" ]]; then
      printf '\\033]902;%s %s\\007' "$p" "$2"
      return 0
    fi
  done
  echo "No writable LED on BCM $1. Stop Python and check wiring." >&2
  return 1
}
${script}`;
}

export const boardScripts = [
  [
    "Blink a wired LED",
    "Uses the first LED on your board. Change the pause or the number of flashes. Open 3D View while it runs.",
    `pin=\${leds[0]:?Connect an LED and stop Python first}
trap 'gpio_write "$pin" 0' EXIT
for n in 1 2 3; do
  echo "Flash $n on BCM $pin"
  gpio_write "$pin" 1
  sleep 1
  gpio_write "$pin" 0
  sleep 1
done`,
  ],
  [
    "Traffic light",
    "Use the Traffic light circuit. Each LED gets its own time slot. Change one duration and watch the cycle.",
    `for pin in 17 27 22; do
  gpio_write "$pin" 0 || exit 1
done
trap 'for p in 17 27 22; do gpio_write "$p" 0; done' EXIT
for pin in 17 22 27; do
  echo "On: GPIO $pin"
  gpio_write "$pin" 1
  if [[ $pin == 27 ]]; then sleep 1; else sleep 3; fi
  gpio_write "$pin" 0
done`,
  ],
  [
    "Button to LED",
    "Choose the Button input circuit. Toggle the button sample below and rerun to compare the LED state.",
    `button=\${buttons[0]:?Add a button first}
led=\${leds[0]:?Add an LED and stop Python}
value=$(gpio_read "$button") || exit 1
gpio_write "$led" "$value" || exit 1
echo "Button $button -> LED $led = $value"`,
  ],
  [
    "Log changes",
    "Run twice with different pin levels. Compare the last six samples. The log lasts until VM reset.",
    `while read -r pin value; do
  echo "$(date +%T) GPIO $pin $value" >> ~/pins.log
done < ~/gpio.tsv
if [[ -f ~/pins.log ]]; then tail -6 ~/pins.log; else echo "Connect a GPIO device"; fi`,
  ],
  [
    "Process supervisor",
    "A sensor worker fails twice. Give it three attempts, then change the retry limit to two.",
    `for attempt in 1 2 3; do
  ( (( attempt >= 3 )) ) &
  child=$!
  if wait "$child"; then
    echo "Worker $child succeeded on try $attempt"
    exit 0
  fi
  echo "Worker $child failed"
  sleep 1
done
exit 1`,
  ],
  [
    "Deadline monitor",
    "A 20 ms display budget has to cover reading, computing and drawing. Change the draw time to 8.",
    `budget=20
read_ms=4
compute_ms=5
draw_ms=14
slack=$((budget-read_ms-compute_ms-draw_ms))
if ((slack < 0)); then
  echo "Frame late by $((-slack)) ms"
else
  echo "Spare time: $slack ms"
fi`,
  ],
];
