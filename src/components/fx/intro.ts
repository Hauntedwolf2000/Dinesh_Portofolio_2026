"use client";
import { useEffect, useState } from "react";

/**
 * Tiny shared signal for "the preloader has finished", so hero animations
 * start when the curtain lifts instead of playing behind it.
 */
declare global {
  interface Window {
    __introDone?: boolean;
  }
}

const EVENT = "intro:done";

export function markIntroDone() {
  window.__introDone = true;
  window.dispatchEvent(new Event(EVENT));
}

export function useIntroDone() {
  const [done, setDone] = useState(false);
  useEffect(() => {
    if (window.__introDone) {
      setDone(true);
      return;
    }
    const on = () => setDone(true);
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  return done;
}
