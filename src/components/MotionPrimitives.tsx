"use client";

import { useEffect, useRef, useState } from "react";

/**
 * 3. Smoothly counts up/down to the target numeric value when it changes.
 */
export function CountUpNumber({
  value,
  durationMs = 450,
  className,
}: {
  value: number;
  durationMs?: number;
  className?: string;
}) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    const end = value;
    prevRef.current = value;
    if (start === end) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      const raf = requestAnimationFrame(() => setDisplay(end));
      return () => cancelAnimationFrame(raf);
    }

    let rafId = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - t0) / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (end - start) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs]);

  return <span className={className}>{display}</span>;
}

/**
 * 5. Magnetic pointer pull for interactive buttons (desktop fine pointer only).
 */
export function handleMagneticMove(
  e: React.PointerEvent<HTMLElement>,
  strength = 0.16
) {
  if (e.pointerType !== "mouse") return;
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
  const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
  el.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
}

export function handleMagneticLeave(e: React.PointerEvent<HTMLElement>) {
  e.currentTarget.style.transform = "";
}

/**
 * 6. Pointer spotlight updater for `.ux-spotlight` cards.
 */
export function handleSpotlightMove(e: React.PointerEvent<HTMLElement>) {
  if (e.pointerType !== "mouse") return;
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${e.clientX - rect.left}px`);
  el.style.setProperty("--my", `${e.clientY - rect.top}px`);
}
