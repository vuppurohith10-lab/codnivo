import React, { useEffect, useRef } from "react";
import Signals from "./Signals.jsx";
export default function Studio({ small = false }) {
  const ref = useRef();
  useEffect(() => {
    const el = ref.current;
    if (
      small ||
      navigator.connection?.saveData ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    let live = true,
      release,
      timer;
    const fail = () => {
      delete el.dataset.drawn;
    };
    el.addEventListener("webglcontextlost", fail);
    const start = () => {
      import("../simulators/hardware/studio.js")
        .then(({ mount }) => {
          if (live) release = mount(el);
        })
        .catch(fail);
    };
    const idle =
      typeof requestIdleCallback === "function"
        ? requestIdleCallback(start, { timeout: 1500 })
        : (timer = setTimeout(start, 250));
    return () => {
      live = false;
      if (typeof cancelIdleCallback === "function" && timer === undefined)
        cancelIdleCallback(idle);
      clearTimeout(timer);
      el.removeEventListener("webglcontextlost", fail);
      release?.();
    };
  }, [small]);
  return (
    <div className="studio" aria-hidden="true">
      {!small && <Signals />}
      <img alt="" src="/nivo.webp" />
      {!small && <canvas ref={ref} />}
    </div>
  );
}
