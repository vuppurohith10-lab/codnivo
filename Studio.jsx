import React, { useEffect, useRef } from "react";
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
      release;
    const fail = () => {
      delete el.dataset.drawn;
    };
    el.addEventListener("webglcontextlost", fail);
    import("./studio.js")
      .then(({ mount }) => {
        if (live) release = mount(el);
      })
      .catch(fail);
    return () => {
      live = false;
      el.removeEventListener("webglcontextlost", fail);
      release?.();
    };
  }, [small]);
  return (
    <div className="studio" aria-hidden="true">
      <div className="orbit" />
      <div className="orbit tilt" />
      <img alt="" src="/nivo.webp" />
      <canvas ref={ref} />
    </div>
  );
}
