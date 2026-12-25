# Codnivo Raspberry Pi 4 simulator

Run Python in a browser worker, wire components to the 40-pin header, and inspect output in a Three.js workbench. The local build contains Python 3.14, NumPy, Pillow and OpenCV, with simulated device drivers for the supported APIs.

## Run

Use Node.js 22.12 or newer. Run `npm ci` on a fresh checkout, then `npm run build` and `npm start`. Open the localhost address printed by Vite. For development run `npm run dev`.

## Workbench

- Run or stop main.py with Ctrl/Command + Enter. Drag to orbit, right-drag to pan and scroll to zoom. Switch to Desk for the HDMI monitor. Select a GPIO header pin to inspect the live pinout.
- **Add component** connects one part. **Build circuit** supports click or drag from the library, filtering, configuration, removal, undo, redo and 3D preview. Select a part and click a GPIO or chip-select pin in the preview to reroute it. The inspector also offers keyboard-accessible selectors. I²C addresses, camera models, chip selects and signal pins are editable. Power, ground, data lines and resistors are routed automatically.
- Applying a circuit stops the simulation. Enable **Replace main.py with generated Python** to generate a program for all connected parts. Otherwise the existing code stays intact. Save downloads the project or script, and opens JSON or Python files. Code, parts and device controls autosave locally in this browser.
- **Devices** provides live input controls, display output, camera previews, photo downloads and a bus monitor. **Libraries** opens wired examples. **Stress test** uses a separate Python worker for 10,000, 100,000 or 500,000 virtual transfers and GPIO checks. Timings exclude startup and depend on your browser.
- A circuit can include five LEDs or buttons, one of each other component and one camera, up to 20 parts. SPI0 has two chip selects shared among three SPI component types. Pin conflicts are rejected. Hold a button on the board or its component card to simulate input.

## AI and camera projects

1. Open **Examples → Live object detection**. In **Devices**, choose **System camera** for live video or **Sample photo** to test detection with no camera access. The animated **Virtual scene** also works for motion and color tracking.
2. Select **Run simulation**. The first run initializes Python, OpenCV and local models. The camera, TFT and 3D display update with annotated frames. Confidence controls which detections are drawn. **Save preview** exports the last displayed JPEG. The primary camera capture and **Download capture** are separate from the annotated preview.
3. Try **Face detection** for an LED indicator, **Face blur**, **Motion alarm**, **Color tracking** with a servo, **QR scanner**, **TFT camera monitor**, **PIR camera trap**, **Camera preview** or **Edge detection**. For the PIR project press **Trigger motion** and then **Clear motion** before triggering again. The QR reader prints decoded text without following links.

The simulator-specific `codnivo_vision` module exposes `ObjectDetector`, `FaceDetector`, `draw` and `labels`. Use `detector.detect(frame)` with a BGR NumPy frame from `cv2.VideoCapture(0)` or `Picamera2.capture_array()` in RGB888 mode. Each result has label, confidence, x, y, w and h fields. Pass an optional `threshold` in the range 0–1 to override the slider. NanoDet and YuNet use the CPU through OpenCV DNN in the worker. Inference latency varies by browser and processor. The displayed time covers detection for one frame. Detectors can miss objects and faces. Face blur is a demonstration and cannot guarantee anonymization.

The ILI9341 simulation supports a fixed 320 × 240 landscape framebuffer, Pillow image output, RGB565 fill and SPI address-window commands 0x2A, 0x2B and 0x2C. Choose the chip select, DC and RST in the inspector. For a custom monitor, add Pi Camera and ILI9341 in **Build circuit** and enable generated Python. The ring is a 12-pixel RGB array. The relay is an active-high logical switch. The PIR sensor is independent of the video motion example.

## Supported API subsets

| Interface | Virtual devices | Python imports |
| --- | --- | --- |
| GPIO and PWM | LED, push button, piezo buzzer, SG90 servo, HC-SR04, PIR, relay, DHT22, WS2812B ring | gpiozero, RPi.GPIO, digitalio, adafruit_dht, neopixel |
| I²C bus 1 | BME280, BH1750, MPU6050, SSD1306, LCD 16×2 | smbus, smbus2, board, busio, adafruit_bme280, bme280, adafruit_bh1750, adafruit_mpu6050, mpu6050, adafruit_ssd1306, RPLCD.i2c |
| SPI0 CE0 and CE1 | MCP3008 8-channel ADC, MAX7219 matrix, ILI9341 TFT LCD | spidev, gpiozero, board, busio, digitalio, adafruit_mcp3xxx, adafruit_rgb_display.ili9341 |
| CSI | Camera Module 2, Camera Module 3 or HQ Camera | picamera2, picamera, cv2, numpy, PIL, codnivo_vision |
| HDMI | Simulated desktop, terminal and framebuffer | screen |

The device APIs implement common calls for these models. They do not cover every hardware register, timing behavior, error or library feature. Pi Camera defaults to your system camera. Open **Examples → Camera preview → Devices**, run the simulation and allow video in your browser. The webcam is requested only when Python starts capture. Audio is never requested. Stop the simulation or call stop(), close() or release() to turn off the camera. To work without a webcam, choose **Virtual scene** or **Sample photo** under **Devices → Camera source** before running. Source selection is local to the tab and excluded from project files. The simulator processes frames locally. Python can read and transmit them, so only run trusted code. Use HTTPS or localhost and allow camera access in your browser and operating system. Maximum capture size is 1920 × 1080. The buzzer has a visual indicator. The servo uses a simulated pulse width. The LCD uses the high-level CharLCD driver. The simulated desktop does not start Linux. The simulator does not model electrical faults, analog currents or ARM execution. It cannot validate the safety of a physical circuit.

## Verification

Build first. Install a Chromium test browser with `npx playwright install chromium` if needed. Run `npm test` for the browser, mobile layout, circuit builder, stress and Python API suites. Run `npm run test:stress` for worker-only checks or `npm run test:camera` for Chromium camera tests with a synthetic video source. Run `npm run test:vision` for model predictions, QR decoding, TFT pixels, confidence changes and sensor control checks. The test scripts launch local Vite preview servers. To update the three bundled wheels after a Pyodide upgrade, run `node tests/fetch-wheels.mjs` and rebuild. This verifies checksums against the installed runtime lockfile.

## Hosting

Serve the contents of dist/ on a dedicated origin with HTTPS, including the headers in public/_headers. Use JavaScript MIME types for .mjs and application/wasm for .wasm. Keep Python assets next to the app. Vite applies cross-origin isolation locally. The live control fallback without those headers needs browser support for WebAssembly JSPI. WebGL 2 enables 3D. Pinout remains available without WebGL. Only run trusted programs. Python can access browser APIs in the worker. Do not host alongside sensitive applications or credentials.

## References

[Pi 4 Model B](https://www.raspberrypi.com/products/raspberry-pi-4-model-b/), [GPIO header](https://pinout.xyz/), [GPIO Zero](https://gpiozero.readthedocs.io/en/stable/recipes.html), [Adafruit MCP3xxx](https://docs.circuitpython.org/projects/mcp3xxx/en/latest/api.html). The bundled Figtree font license is in public/fonts/OFL.txt.


## Model and fixture credits

The two model files are unmodified OpenCV Zoo downloads. License texts ship beside them in `public/models`. The application loads them from the local origin when the program imports `codnivo_vision`.

- [NanoDet](https://github.com/opencv/opencv_zoo/tree/main/models/object_detection_nanodet), November 2022 ONNX model, Apache 2.0. SHA-256 `4b82da9944b88577175ee23a459dce2e26e6e4be573def65b1055dc2d9720186`.
- [YuNet](https://github.com/opencv/opencv_zoo/tree/main/models/face_detection_yunet), March 2023 ONNX model, MIT. SHA-256 `8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4`.
- [NASA portrait of Eileen Collins via scikit-image](https://scikit-image.org/docs/stable/api/skimage.data.html#skimage.data.astronaut), public domain. The sample is a fixed image for local testing.
