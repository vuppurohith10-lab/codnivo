import React, { Component, useLayoutEffect, useRef, useEffect } from "react";
import { flushSync } from "react-dom";
import "../styles/panels.css";

export class RecoveryBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error) {
    // A Pages rollout can briefly return a 404 for a new course bundle.
    // Retry only a fresh, untouched page. Never interrupt a working session.
    if (
      !/failed to fetch dynamically imported module|importing a module script failed|error loading dynamically imported module/i.test(error?.message) ||
      !navigator.onLine || performance.now() > 15000 ||
      navigator.userActivation?.hasBeenActive !== false
    ) return;
    try {
      const key = "codnivo.lastBundleRetry";
      if (Date.now() - Number(sessionStorage.getItem(key)) < 60000) return;
      sessionStorage.setItem(key, String(Date.now()));
      this.retry = setTimeout(() => {
        if (!navigator.userActivation.hasBeenActive && navigator.onLine)
          location.reload();
      }, 1200);
    } catch {
      // Storage may be disabled. Keep the manual recovery button.
    }
  }
  componentWillUnmount() {
    clearTimeout(this.retry);
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <section role="alert" className="panelRecovery">
        <h2>We couldn’t open this view.</h2>
        <p>Check your connection and refresh to get the latest version.</p>
        <button className="orange" onClick={() => location.reload()}>
          Reload this page
        </button>
        <a href="/learn/">Browse lesson notes</a>
      </section>
    );
  }
}

export function changeCategory(update) {
  if (
    !document.startViewTransition ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    update();
    return;
  }
  const transition = document.startViewTransition(() => flushSync(update));
  transition.ready.catch(() => {}); // A newer selection may skip this animation.
}

// The indicator follows both width and position, including wrapped rows on phones.
export function MotionRail({
  selected,
  children,
  className,
  as: Tag = "div",
  ...props
}) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const active = el.querySelector(
      '[aria-selected="true"],[aria-pressed="true"],[aria-current="page"]',
    );
    if (!active) { delete el.dataset.placed; return; }
    const position = () => {
      const target = active.offsetWidth ? active : el.querySelector("select");
      if (!target?.offsetWidth) {
        delete el.dataset.placed;
        return;
      }
      const {
        offsetLeft: x,
        offsetTop: y,
        offsetWidth: w,
        offsetHeight: h,
      } = target;
      el.style.setProperty("--rail-x", x + "px");
      el.style.setProperty("--rail-y", y + "px");
      el.style.setProperty("--rail-w", w + "px");
      el.style.setProperty("--rail-h", h + "px");
      el.style.setProperty("--rail-scale-x", w / 100);
      el.style.setProperty("--rail-scale-y", h / 40);
      el.dataset.placed = "true";
    };
    position();
    if (!window.ResizeObserver) return;
    const observer = new ResizeObserver(position);
    observer.observe(el);
    for (const button of el.querySelectorAll("button, select"))
      observer.observe(button);
    return () => observer.disconnect();
  }, [selected]);
  return (
    <Tag
      {...props}
      ref={ref}
      className={Tag === "nav" ? "workspaceNav" : className + " motionRail"}
    >
      {children}
    </Tag>
  );
}

export function CourseCard(props) {
  const frame = useRef(0);
  function reset() {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
  }
  useEffect(() => reset, []);
  function move(event) {
    if (
      event.pointerType !== "mouse" ||
      frame.current ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const { currentTarget: card, clientX, clientY } = event;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const r = card.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const x = (clientX - r.left) / r.width,
        y = (clientY - r.top) / r.height;
      card.style.setProperty("--mx", x * 100 + "%");
      card.style.setProperty("--my", y * 100 + "%");
      // Keep the hit target and course title stationary.
      card.style.setProperty("--lean-x", (0.5 - y) * 6 + "deg");
      card.style.setProperty("--lean-y", (x - 0.5) * 8 + "deg");
    });
  }
  function leave(e) {
    reset();
    for (const prop of ["--lean-x", "--lean-y", "--mx", "--my"])
      e.currentTarget.style.removeProperty(prop);
  }
  return (
    <button
      {...props}
      onPointerMove={move}
      onPointerLeave={leave}
      onPointerCancel={leave}
      onLostPointerCapture={leave}
    />
  );
}
