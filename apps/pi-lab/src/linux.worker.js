import { V86 } from "v86";

let vm,
  payload,
  paused = false;
const encoder = new TextEncoder();
const binary = (text) => btoa(String.fromCharCode(...encoder.encode(text)));
let queue = [],
  tail = "",
  timer;
function output(byte) {
  queue.push(byte);
  tail = (tail + String.fromCharCode(byte)).slice(-20);
  if (tail.endsWith("\x1b]900;upload\x07") && payload) {
    vm.serial0_send(payload);
    payload = null;
  }
  if (tail.endsWith("\x1b]900;ready\x07")) postMessage({ ready: true });
  if (!timer)
    timer = setTimeout(() => {
      const out = Uint8Array.from(queue);
      queue = [];
      timer = null;
      postMessage({ out }, [out.buffer]);
    }, 20);
}

async function boot(base, memory) {
  async function image(name) {
    const response = await fetch(base + name, { credentials: "omit" });
    if (!response.ok) throw Error(name);
    return { buffer: await response.arrayBuffer() };
  }
  const [bios, bzimage, initrd, wasm] = await Promise.all(
    ["bios.bin", "vmlinuz.bin", "root.bin", "v86.wasm"].map(image),
  );
  vm = new V86({
    bios,
    bzimage,
    initrd,
    wasm_fn: async (imports) =>
      (await WebAssembly.instantiate(wasm.buffer, imports)).instance.exports,
    memory_size: (memory === 256 ? 256 : 128) << 20,
    cmdline:
      "console=ttyS0,115200 rdinit=/init tsc=reliable random.trust_cpu=on loglevel=1 acpi=off",
    disable_keyboard: true,
    disable_mouse: true,
    disable_speaker: true,
    autostart: false,
  });
  vm.add_listener("serial0-output-byte", output);
  vm.add_listener("emulator-ready", () => {
    if (!paused) vm.run();
  });
}

onmessage = ({ data }) => {
  if (data.base) boot(data.base, data.memory).catch(() => postMessage({ failed: true }));
  else if (data.pause !== undefined) {
    paused = data.pause;
    if (vm) paused ? vm.stop() : vm.run();
  } else if (data.script && !payload) {
    const script = binary(data.script);
    payload =
      "@" +
      binary(data.pins) +
      "\r" +
      script.match(/.{1,256}/g).join("\r") +
      "\r.\r";
    vm.serial0_send("\x15lab\r");
  } else if (data.input) {
    if (data.input === "\x03") payload = null;
    vm.serial_send_bytes(0, encoder.encode(data.input));
  }
};
