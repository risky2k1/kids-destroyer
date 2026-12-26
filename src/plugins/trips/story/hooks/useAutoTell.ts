'use client';

import { useEffect, useRef, useState } from 'react';

const SPEED = 85; // px per second

/** Scrolls the page by itself until the reader takes over or the story ends. */
export function useAutoTell() {
  const [telling, setTelling] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!telling) return;
    const stop = () => setTelling(false);
    // The button toggles by itself; stopping here too would start it again.
    const takeOver = (e: Event) => {
      const presses = !(e instanceof KeyboardEvent) || e.key === 'Enter' || e.key === ' ';
      if (!presses || !button.current?.contains(e.target as Node)) stop();
    };
    const end = () => document.documentElement.scrollHeight - window.innerHeight;
    // Told to the end already: tell it again.
    if (window.scrollY >= end() - 2) window.scrollTo(0, 0);

    let at = window.scrollY;
    let last: number | null = null;
    let frame = requestAnimationFrame(function step(now) {
      // Someone else moved the page (scrollbar, find in page).
      if (Math.abs(window.scrollY - at) > 3) return stop();
      // A tab that slept must not jump.
      at += (SPEED * Math.min(now - (last ?? now), 100)) / 1000;
      last = now;
      window.scrollTo(0, at);
      if (at >= end()) return stop();
      frame = requestAnimationFrame(step);
    });
    const events = ['wheel', 'touchstart', 'pointerdown', 'keydown'];
    for (const name of events) window.addEventListener(name, takeOver, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      for (const name of events) window.removeEventListener(name, takeOver);
    };
  }, [telling]);

  return { telling, toggle: () => setTelling((on) => !on), button };
}
