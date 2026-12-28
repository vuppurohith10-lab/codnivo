// Cross-browser system camera manager (Chrome, Safari/iOS, Firefox, Edge, Android).
// Call request() directly inside a user click gesture (Run or Enable camera) so
// the browser can request permission when its settings allow a prompt.
export function createSystemCamera(onStatus, onDisconnect) {
  let session = null;
  let facing = "user";
  let lastErrorMsg = "";

  function mountVideo(video) {
    video.muted = true;
    video.defaultMuted = true;
    video.autoplay = true;
    video.playsInline = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.setAttribute("muted", "");
    // Keep the video attached off-screen so iOS/macOS WebKit does not stall decoding.
    Object.assign(video.style, {
      position: "fixed",
      left: "-9999px",
      top: "0",
      width: "1px",
      height: "1px",
      opacity: "0",
      pointerEvents: "none",
    });
    document.body?.appendChild(video);
  }

  function close() {
    const current = session;
    session = null;
    if (!current) return;
    current.cancel();
    current.video.pause();
    current.video.srcObject = null;
    current.video.remove();
    current.stream?.getTracks().forEach((track) => track.stop());
    onStatus("idle");
  }

  function friendlyError(e) {
    const map = {
      NotAllowedError:
        "Camera permission denied. Allow camera access in your browser site settings (lock/camera icon in the address bar).",
      PermissionDeniedError:
        "Camera permission denied. Allow camera access in your browser settings.",
      NotFoundError:
        "No camera detected on this device. Connect a webcam or switch to Virtual scene.",
      NotReadableError:
        "Camera is busy or blocked by another app or tab. Close it and try again.",
      OverconstrainedError:
        "Your camera does not support the requested resolution. Switching to default constraints failed.",
      SecurityError:
        "Camera access requires HTTPS (or localhost) and an allowed Permissions-Policy.",
      AbortError:
        "Camera startup was interrupted. Try clicking Enable camera again.",
    };
    const msg = map[e?.name] || e?.message || "Unable to open system camera.";
    return msg + " Or choose Virtual scene in Devices and run again.";
  }

  async function acquireStream(requestedFacing) {
    if (document.featurePolicy?.allowsFeature("camera") === false)
      throw Error("Camera access is blocked in this frame. Open the simulator in a new tab and allow camera access.");
    if (!navigator.mediaDevices?.getUserMedia) {
      throw Error(
        "Use HTTPS or localhost in a modern browser with camera support (Safari, Chrome, Firefox, Edge).",
      );
    }
    const attempts = [
      {
        video: {
          facingMode: { ideal: requestedFacing },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      },
      { video: { facingMode: requestedFacing }, audio: false },
      { video: true, audio: false },
    ];
    let lastError;
    for (const constraints of attempts) {
      try {
        return await navigator.mediaDevices.getUserMedia(constraints);
      } catch (e) {
        lastError = e;
        if (
          e?.name !== "OverconstrainedError" &&
          e?.name !== "TypeError" &&
          e?.name !== "NotFoundError"
        ) {
          throw e;
        }
      }
    }
    throw lastError;
  }

  function waitForFirstFrame(video, timeoutMs = 15000) {
    if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        cleanup();
        reject(Error("Timed out waiting for camera video frames."));
      }, timeoutMs);
      const onReady = () => {
        if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
          cleanup();
          resolve();
        }
      };
      const onErr = () => {
        cleanup();
        reject(Error("Camera video stream failed to play."));
      };
      const cleanup = () => {
        clearTimeout(timer);
        video.removeEventListener("loadeddata", onReady);
        video.removeEventListener("canplay", onReady);
        video.removeEventListener("playing", onReady);
        video.removeEventListener("error", onErr);
      };
      video.addEventListener("loadeddata", onReady);
      video.addEventListener("canplay", onReady);
      video.addEventListener("playing", onReady);
      video.addEventListener("error", onErr);
    });
  }

  async function open(current, requestedFacing) {
    onStatus("requesting");
    const stream = await acquireStream(requestedFacing);
    if (session !== current) {
      stream.getTracks().forEach((track) => track.stop());
      return;
    }
    current.stream = stream;
    const video = current.video;
    mountVideo(video);
    const track = stream.getVideoTracks()[0];
    if (track) {
      track.addEventListener(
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
    }
    video.srcObject = stream;
    // Metadata can arrive well before a drawable frame. Bound playback as well.
    await Promise.all([video.play(), waitForFirstFrame(video)]);
    if (session === current) onStatus("live");
  }

  // Synchronous entry point to trigger the browser permission prompt from a click handler.
  function request(requestedFacing = facing) {
    lastErrorMsg = "";
    if (session && requestedFacing === facing) return session.ready;
    if (session) close();
    facing = requestedFacing;
    const video = document.createElement("video");
    const canvas = document.createElement("canvas");
    const current = { video, canvas, stream: null, ready: null };
    session = current;
    const cancelled = new Promise(resolve => { current.cancel = resolve; });
    current.ready = Promise.race([open(current, facing), cancelled]).catch((e) => {
      if (session !== current) return;
      const msg = friendlyError(e);
      lastErrorMsg = msg;
      close();
      onStatus("unavailable", msg);
      throw Error(msg);
    });
    current.ready.catch(() => {});
    return current.ready;
  }

  async function capture({ width, height, zoom, buffer }, worker) {
    let pixels, error;
    if (!session && lastErrorMsg) {
      error = lastErrorMsg;
    } else {
      if (!session) request(facing);
      const current = session;
      try {
        await current.ready;
        if (session !== current) throw Error("Camera session changed. Run again to resume.");
        const { video, canvas } = current;
        if (!video.videoWidth || !video.videoHeight || video.readyState < 2) {
          throw Error("No video frames available. Check your camera.");
        }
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
        const w = width * scale;
        const h = height * scale;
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
        // Always unblock the worker, even on denial, stop or camera switch.
        error = e?.message?.includes("Virtual scene") ? e.message : friendlyError(e);
        if (session === current) {
          close();
          lastErrorMsg = error;
          onStatus("unavailable", error);
        }
      }
    }
    if (buffer) {
      // Negative length denotes an encoded error. The worker wakes immediately
      // once the frame or error message is copied into SharedArrayBuffer.
      const signal = new Int32Array(buffer, 0, 1);
      const bytes = new Uint8Array(buffer, 4);
      const payload = error
        ? new TextEncoder().encode(error).subarray(0, bytes.length)
        : pixels;
      bytes.set(payload);
      Atomics.store(signal, 0, error ? -payload.length : payload.length);
      Atomics.notify(signal, 0);
    } else if (worker) {
      worker.postMessage(
        { type: "camera-result", pixels, error },
        pixels ? [pixels.buffer] : [],
      );
    }
  }

  return {
    request,
    capture,
    close,
    isActive: () => !!session,
    getVideo: () => session?.video || null,
  };
}
