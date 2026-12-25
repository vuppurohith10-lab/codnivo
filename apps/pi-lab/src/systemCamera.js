// Each simulation owns its stream. A late permission grant must never keep a
// camera alive after Stop, navigation, or worker termination.
export function createSystemCamera(onStatus, onDisconnect) {
  let session;
  function close() {
    const current = session;
    session = null;
    if (!current) return;
    current.video.srcObject = null;
    current.stream?.getTracks().forEach((track) => track.stop());
    onStatus("idle");
  }

  async function open(current) {
    if (!navigator.mediaDevices?.getUserMedia)
      throw Error("Use HTTPS or localhost in a browser with camera support.");
    onStatus("requesting");
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
    if (session !== current) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    current.stream = stream;
    const video = current.video;
    stream.getVideoTracks()[0].addEventListener(
      "ended",
      () => {
        if (session === current) {
          close();
          onDisconnect(
            "System camera disconnected. Check camera permissions or choose Virtual scene in Devices.",
          );
        }
      },
      { once: true },
    );
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;
    await video.play();
    if (session === current) onStatus("live");
  }

  async function capture({ width, height, zoom, buffer }, worker) {
    if (!session) {
      session = {
        video: document.createElement("video"),
        canvas: document.createElement("canvas"),
      };
      session.ready = open(session);
    }
    const current = session;
    let pixels, error;
    try {
      await current.ready;
      if (session !== current) return;
      const { video, canvas } = current;
      if (!video.videoWidth || !video.videoHeight || video.readyState < 2)
        throw Error("No video frames available. Check your camera.");
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      const ctx = canvas.getContext("2d", {
        willReadFrequently: true,
        alpha: false,
      });
      const scale =
        Math.min(video.videoWidth / width, video.videoHeight / height) / zoom;
      const w = width * scale,
        h = height * scale;
      ctx.drawImage(
        video,
        (video.videoWidth - w) / 2,
        (video.videoHeight - h) / 2,
        w,
        h,
        0,
        0,
        width,
        height,
      );
      pixels = ctx.getImageData(0, 0, width, height).data;
    } catch (e) {
      if (session !== current) return;
      close();
      const message =
        {
          NotAllowedError:
            "Camera permission denied. Allow camera access in your browser settings.",
          NotFoundError: "No system camera found. Connect a camera.",
          NotReadableError:
            "The camera is busy or unavailable. Close other camera apps.",
        }[e.name] || e.message;
      error = message + " Or choose Virtual scene in Devices and run again.";
      onStatus("unavailable");
    }
    if (buffer) {
      // Negative length denotes an encoded error. The worker sleeps while the
      // permission prompt is open and wakes only after the frame is complete.
      const signal = new Int32Array(buffer, 0, 1);
      const bytes = new Uint8Array(buffer, 4);
      const payload = error
        ? new TextEncoder().encode(error).subarray(0, bytes.length)
        : pixels;
      bytes.set(payload);
      Atomics.store(signal, 0, error ? -payload.length : payload.length);
      Atomics.notify(signal, 0);
    } else {
      worker.postMessage(
        { type: "camera-result", pixels, error },
        pixels ? [pixels.buffer] : [],
      );
    }
  }
  return { capture, close };
}
