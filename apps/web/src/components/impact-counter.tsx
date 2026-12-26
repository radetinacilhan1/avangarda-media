"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { canAnimateCounter, counterFrame, COUNTER_DURATION, markCounterSeen } from "@/lib/visible-counter";

export function ImpactCounter({ id, value, locale, unavailable }: {
  id: string; value: number | null; locale: string; unavailable?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const [frame, setFrame] = useState<{ target: number; value: number } | null>(null);
  const valid = typeof value === "number" && Number.isFinite(value) && value >= 0;
  const format = useMemo(() => new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format, [locale]);
  const final = valid ? format(value) : "—";

  useEffect(() => {
    // A changed CMS value cancels the previous run. Discard its last frame even
    // when this counter was already seen, so A -> B -> A cannot revive it.
    setFrame(null);
    const element = ref.current;
    if (!element || !valid || !window.IntersectionObserver) return;
    let storage: Storage;
    try { storage = window.sessionStorage; } catch { return; }
    if (!canAnimateCounter(storage, id)) return;
    let raf = 0;
    let started = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finish = () => { cancelAnimationFrame(raf); setFrame(null); };
    const motionChange = () => { if (reduced.matches) finish(); };
    reduced.addEventListener("change", motionChange);
    const observer = new IntersectionObserver(entries => {
      if (started || !entries.some(entry => entry.isIntersecting)) return;
      started = true;
      observer.disconnect();
      markCounterSeen(storage, id);
      if (reduced.matches || value === 0) return;
      const start = performance.now();
      setFrame({ target: value, value: 0 });
      let last = 0;
      const tick = (now: number) => {
        if (now - start >= COUNTER_DURATION) { finish(); return; }
        const next = counterFrame(value, now - start);
        if (last !== next) {
          last = next;
          setFrame({ target: value, value: next });
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }, { threshold: 0.25 });
    observer.observe(element);
    return () => { observer.disconnect(); cancelAnimationFrame(raf); reduced.removeEventListener("change", motionChange); };
  }, [id, value, valid]);

  const moving = frame?.target === value;
  const spoken = moving ? final : !valid ? unavailable : undefined;
  return <span className="impact-counter" ref={ref} data-counter-id={id}>
    {spoken ? <span className="sr-only">{spoken}</span> : null}
    <strong aria-hidden={spoken ? "true" : undefined} className="impact-counter__value">{moving ? format(frame.value) : final}</strong>
  </span>;
}
