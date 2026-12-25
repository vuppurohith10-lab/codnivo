"""Small, in-memory GPIO backends used by the Pi lab worker."""
import sys
import time
import signal
import traceback
import linecache
import json
import types
from pyodide.ffi import run_sync, can_run_sync
import sim_io

_header = json.loads(_layout)
_values, _modes, _pulls, _timers = {}, {}, {}, {}
_buttons = []


def _bcm(pin):
    if isinstance(pin, str):
        name = pin.upper()
        if name.startswith(("BOARD", "J8:")):
            return _physical(int(name.removeprefix("BOARD").removeprefix("J8:")))
        pin = int(name.removeprefix("GPIO").removeprefix("BCM"))
    if type(pin) is not int or pin not in _header:
        raise ValueError(f"Invalid GPIO {pin}. Use a BCM number from 0 to 27.")
    return pin


def _physical(number):
    if not isinstance(number, int) or not 1 <= number <= 40 or type(_header[number-1]) is not int:
        raise ValueError(f"Physical pin {number} is not a GPIO pin")
    return _header[number-1]


def _wait(ms):
    future = sim_io.wait(ms)
    if future is not None:
        if not can_run_sync():
            raise RuntimeError("Use the local server with cross-origin isolation or a browser with WebAssembly JSPI support.")
        run_sync(future)


def _publish(pin, mode, value):
    if pin in _reserved:
        raise ValueError(f"GPIO {pin} is reserved by a connected bus. Change the wiring first.")
    if (_modes.get(pin), _values.get(pin)) != (mode, value):
        _modes[pin], _values[pin] = mode, value
        sim_io.pin(pin, mode, float(value))


def _read(pin):
    if sim_io.needs_poll():
        _wait(0)
    if _modes.get(pin) == 'OUT':
        return int(_values[pin] > 0)
    value = int(_pulls.get(pin, False)) if not sim_io.connected(pin) else 0
    if _parts.get("pir",{}).get("pin")==pin:
        value = int(bool(_sample("pir")))
    _publish(pin, 'IN', value)
    return value


def _tick():
    for pin, timer in list(_timers.items()):
        timer()
    for button in list(_buttons):
        pressed = button.is_pressed
        if pressed != button._previous:
            button._previous = pressed
            handler = button.when_pressed if pressed else button.when_released
            if handler:
                handler()


def _sleep(seconds):
    if seconds < 0:
        raise ValueError("sleep length must be non-negative")
    end = time.monotonic() + seconds
    _tick()
    while True:
        remaining = max(0, end - time.monotonic())
        _wait(min(remaining, .012 if _buttons or _timers else .2) * 1000)
        _tick()
        if time.monotonic() >= end:
            return


def _pause():
    while True:
        _sleep(.2)


time.sleep = _sleep
signal.pause = _pause


class _Device:
    def __init__(self, pin):
        self._pin = _bcm(pin)
        self.pin = f"GPIO{self._pin}"

    def close(self):
        _timers.pop(self._pin, None)
        _pulls.pop(self._pin, None)
        _publish(self._pin, 'IN', 0)
        if self in _buttons:
            _buttons.remove(self)

    def __enter__(self):
        return self

    def __exit__(self, *args):
        self.close()


class LED(_Device):
    _pwm = False

    def __init__(self, pin, *, active_high=True, initial_value=False):
        super().__init__(pin)
        self.active_high = active_high
        self.value = initial_value or 0

    @property
    def value(self):
        value = _values.get(self._pin, 0)
        return value if self.active_high else 1-value

    @value.setter
    def value(self, value):
        _timers.pop(self._pin, None)
        if self._pwm and not 0 <= value <= 1:
            raise ValueError("PWM brightness must be between 0 and 1")
        val = float(value) if self._pwm else int(bool(value))
        _publish(self._pin, 'OUT', val if self.active_high else 1-val)

    @property
    def is_lit(self):
        return bool(self.value)

    is_active = is_lit

    def on(self):
        self.value = 1

    def off(self):
        self.value = 0

    def toggle(self):
        self.value = 1-self.value

    def _sequence(self, on, off, up, down, n, background):
        start = time.monotonic()
        cycle = on + off + up + down
        if cycle <= 0 or min(on, off, up, down) < 0:
            raise ValueError("Invalid blink duration")

        def step():
            t = time.monotonic() - start
            if n is not None and t >= cycle*n:
                self.off()
                return
            t %= cycle
            val = t/up if t < up else 1 if t < up+on else 1-(t-up-on)/down if t < up+on+down else 0
            _publish(self._pin, 'OUT', val if self.active_high else 1-val)

        _timers[self._pin] = step
        step()
        if not background:
            while self._pin in _timers:
                _sleep(.012)

    def blink(self, on_time=1, off_time=1, n=None, background=True):
        self._sequence(on_time, off_time, 0, 0, n, background)


class PWMLED(LED):
    _pwm = True

    def __init__(self, pin, *, active_high=True, initial_value=0, frequency=100):
        self.frequency = frequency
        super().__init__(pin, active_high=active_high, initial_value=initial_value)

    def pulse(self, fade_in_time=1, fade_out_time=1, n=None, background=True):
        self._sequence(0, 0, fade_in_time, fade_out_time, n, background)


class Button(_Device):
    def __init__(self, pin, *, pull_up=True, bounce_time=None):
        super().__init__(pin)
        if not pull_up:
            raise ValueError("Simulated push buttons connect to GND. Use pull_up=True.")
        _pulls[self._pin] = True
        _publish(self._pin, 'IN', 1)
        self.when_pressed = self.when_released = None
        self._previous = self.is_pressed
        _buttons.append(self)

    @property
    def is_pressed(self):
        return not _read(self._pin)

    is_active = is_pressed

    @property
    def value(self):
        return int(self.is_pressed)

    def _until(self, state, timeout):
        start = time.monotonic()
        while self.is_pressed != state:
            if timeout is not None and time.monotonic()-start >= timeout:
                return False
            _sleep(.01)
        return True

    def wait_for_press(self, timeout=None):
        return self._until(True, timeout)

    def wait_for_release(self, timeout=None):
        return self._until(False, timeout)


_zero = types.ModuleType("gpiozero")
_zero.LED, _zero.PWMLED, _zero.Button = LED, PWMLED, Button
_zero.OutputDevice = _zero.DigitalOutputDevice = LED
sys.modules['gpiozero'] = _zero

_gpio = types.ModuleType("RPi.GPIO")
_gpio.BCM, _gpio.BOARD = 11, 10
_gpio.IN, _gpio.OUT, _gpio.HIGH, _gpio.LOW = 1, 0, 1, 0
_gpio.PUD_OFF, _gpio.PUD_DOWN, _gpio.PUD_UP = 20, 21, 22
_mode = None


def setmode(mode):
    global _mode
    if mode not in (_gpio.BCM, _gpio.BOARD):
        raise ValueError("Use GPIO.BCM or GPIO.BOARD")
    _mode = mode


def _channel(channel):
    if _mode is None:
        raise RuntimeError("Set GPIO numbering first with GPIO.setmode()")
    return _physical(channel) if _mode == _gpio.BOARD else _bcm(channel)


def setup(channel, direction, pull_up_down=_gpio.PUD_OFF, initial=None):
    if isinstance(channel, (tuple, list)):
        for ch in channel:
            setup(ch, direction, pull_up_down, initial)
        return
    pin = _channel(channel)
    if direction == _gpio.OUT:
        _publish(pin, 'OUT', int(bool(initial)))
    elif direction == _gpio.IN:
        _pulls[pin] = pull_up_down == _gpio.PUD_UP
        _publish(pin, 'IN', int(_pulls[pin]))
        _read(pin)
    else:
        raise ValueError("Use GPIO.IN or GPIO.OUT")


def output(channel, value):
    if isinstance(channel, (tuple, list)):
        for i, ch in enumerate(channel):
            output(ch, value[i] if isinstance(value, (list, tuple)) else value)
        return
    pin = _channel(channel)
    if _modes.get(pin) != 'OUT':
        raise RuntimeError(f"Set up channel {channel} as GPIO.OUT first")
    _publish(pin, 'OUT', int(bool(value)))


class PWM:
    def __init__(self, channel, frequency):
        self.pin = _channel(channel)
        self.ChangeFrequency(frequency)

    def ChangeFrequency(self, frequency):
        if frequency <= 0:
            raise ValueError("Frequency must be positive")
        self.frequency = frequency

    def ChangeDutyCycle(self, duty):
        if not 0 <= duty <= 100:
            raise ValueError("Duty cycle must be between 0 and 100")
        _publish(self.pin, 'OUT', duty/100)

    start = ChangeDutyCycle

    def stop(self):
        self.ChangeDutyCycle(0)


def cleanup(channel=None):
    global _mode
    channels = channel if isinstance(channel, (list, tuple)) else [channel]
    for pin in list(_modes) if channel is None else map(_channel, channels):
        _pulls.pop(pin, None)
        _publish(pin, 'IN', 0)
    if channel is None:
        _mode = None


_gpio.setmode, _gpio.getmode = setmode, lambda: _mode
_gpio.setwarnings = lambda enabled: None
_gpio.setup, _gpio.output, _gpio.cleanup = setup, output, cleanup
_gpio.input, _gpio.PWM = lambda ch: _read(_channel(ch)), PWM
sys.modules["RPi"] = types.ModuleType("RPi")
sys.modules["RPi"].GPIO = sys.modules["RPi.GPIO"] = _gpio

# Live HDMI screen graphics helper (coordinates: 0..1000 x 0..600).
_screen = types.ModuleType("screen")


def _emit_screen(payload):
    sim_io.screen(json.dumps(payload))


_screen.width = 1000
_screen.height = 600
_screen.clear = lambda color="#090d16": _emit_screen({"op": "clear", "color": str(color)})
_screen.rect = lambda x, y, w, h, color="#38bdf8": _emit_screen(
    {"op": "rect", "x": float(x), "y": float(y), "w": float(w), "h": float(h), "color": str(color)}
)
_screen.circle = lambda x, y, r, color="#22c55e": _emit_screen(
    {"op": "circle", "x": float(x), "y": float(y), "r": float(r), "color": str(color)}
)
_screen.line = lambda x1, y1, x2, y2, color="#e2e8f0", width=2: _emit_screen(
    {"op": "line", "x1": float(x1), "y1": float(y1), "x2": float(x2), "y2": float(y2), "color": str(color), "width": float(width)}
)
_screen.text = lambda x, y, text, color="#f8fafc", size=28, align="left", bold=False: _emit_screen(
    {"op": "text", "x": float(x), "y": float(y), "text": str(text)[:180], "color": str(color), "size": float(size), "align": str(align), "bold": bool(bold)}
)
sys.modules["screen"] = _screen


def _execute(source):
    linecache.cache["main.py"] = (len(source), None, source.splitlines(True), "main.py")
    try:
        exec(compile(source, "main.py", "exec"), {"__name__": "__main__", "__file__": "main.py"})
    except SystemExit as exc:
        if exc.code:
            return f"SystemExit: {exc.code}"
    except BaseException as exc:
        frames = [f for f in traceback.extract_tb(exc.__traceback__) if f.filename == "main.py"]
        return "".join(traceback.format_list(frames) + traceback.format_exception_only(type(exc), exc)).strip()
