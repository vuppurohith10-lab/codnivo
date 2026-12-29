import React, { useRef, useState, useEffect } from "react";
import { Layers } from "lucide-react";
export default function Chip() {
  const canvas = useRef(),
    model = useRef(),
    [ready, setReady] = useState(false),
    [expanded, expand] = useState(true);
  useEffect(() => {
    const el = canvas.current;
    if (navigator.connection?.saveData || !window.WebGL2RenderingContext)
      return;
    let live = true;
    const lost = () => {
      if (live) setReady(false);
    };
    const view = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      view.disconnect();
      import("../simulators/hardware/chip.js")
        .then(({ mountChip }) => {
          if (!live) return;
          model.current = mountChip(el);
          setReady(true);
        })
        .catch(lost);
    });
    view.observe(el.parentElement);
    el.addEventListener("webglcontextlost", lost);
    return () => {
      live = false;
      view.disconnect();
      el.removeEventListener("webglcontextlost", lost);
      model.current?.dispose();
    };
  }, []);
  return (
    <div className={"libraryChip" + (ready ? " isReady" : "")}>
      {!ready && <img src="/nivo.webp" alt="" />}
      <canvas ref={canvas} aria-hidden="true" />
      {ready && (
        <button
          type="button"
          aria-label={expanded ? "Assemble chip" : "Explore chip layers"}
          onClick={() => {
            model.current.expand(!expanded);
            expand(!expanded);
          }}
        >
          <Layers />
          {expanded ? "Assemble" : "Show layers"}
        </button>
      )}
    </div>
  );
}
