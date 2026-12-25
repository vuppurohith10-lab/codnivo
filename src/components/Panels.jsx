import React, { Component, useLayoutEffect, useRef, useEffect } from "react";
import { flushSync } from "react-dom";
import "../styles/panels.css";

export class RecoveryBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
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
export function MotionRail({ selected, children, className, ...props }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    const active = el.querySelector(
      '[aria-selected="true"],[aria-pressed="true"]',
    );
    if (!active) return;
    const position = () => {
      el.style.setProperty("--rail-x", active.offsetLeft + "px");
      el.style.setProperty("--rail-y", active.offsetTop + "px");
      el.style.setProperty("--rail-w", active.offsetWidth + "px");
      el.style.setProperty("--rail-h", active.offsetHeight + "px");
      el.dataset.placed = "true";
    };
    position();
    const observer = new ResizeObserver(position);
    observer.observe(el);
    for (const button of el.querySelectorAll("button"))
      observer.observe(button);
    return () => observer.disconnect();
  }, [selected]);
  return (
    <div {...props} ref={ref} className={className + " motionRail"}>
      {children}
    </div>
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
      card.style.transform =
        "perspective(1000px) rotateX(" +
        (0.5 - y) * 6 +
        "deg) rotateY(" +
        (x - 0.5) * 8 +
        "deg) translateY(-4px)";
    });
  }
  function leave(e) {
    reset();
    e.currentTarget.style.transform = "";
  }
  return (
    <button
      {...props}
      onPointerMove={move}
      onPointerLeave={leave}
      onPointerCancel={leave}
    />
  );
}
