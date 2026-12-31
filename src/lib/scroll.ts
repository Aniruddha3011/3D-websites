/* KTM Bikeville — smooth scroll controller.
 * Lenis (desktop) + GSAP ScrollTrigger, per reference prompt 3.
 * Touch stays native; reduced motion disables smoothing.
 * GSAP ticker drives Lenis (autoRaf off).
 */

import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;
let started = false;

type LenisOpts = {
  lerp?: number;
};

export function initLenis(opts?: LenisOpts): Lenis | null {
  if (started) return lenis;
  const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // On touch or reduced motion, leave native scrolling untouched so it never hangs
  if (isTouch || prefersReduced) {
    window.addEventListener("resize", () => ScrollTrigger.refresh(), { passive: true });
    started = true;
    return null;
  }

  lenis = new Lenis({
    wrapper: document.documentElement,
    lerp: opts?.lerp ?? 0.11,
    smoothWheel: true,
    syncTouch: false,
    autoRaf: false, // driven by the GSAP ticker below
    orientation: "vertical",
    gestureOrientation: "vertical",
    infinite: false,
  });

  gsap.ticker.add((time) => {
    lenis!.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  lenis.on("scroll", () => {
    ScrollTrigger.update();
  });

  window.addEventListener("resize", () => ScrollTrigger.refresh(), { passive: true });

  started = true;
  (window as Window & { __ktmLenis?: Lenis | null }).__ktmLenis = lenis;
  return lenis;
}

export function getLenis(): Lenis | null {
  return lenis;
}

export function destroyScroll() {
  const instance = lenis;
  if (instance) {
    instance.destroy();
    lenis = null;
  }
  gsap.ticker.remove((time: number) => {
    instance?.raf(time * 1000);
  });
  ScrollTrigger.getAll().forEach((t) => t.kill());
  ScrollTrigger.refresh();
  started = false;
  (window as Window & { __ktmLenis?: Lenis | null }).__ktmLenis = null;
}

export type ScrollToOpts = {
  offset?: number;
  duration?: number;
};

/* Scroll to a section id or pixel y. One helper used by all links/buttons. */
export function scrollTo(target: string | number, opts?: ScrollToOpts) {
  const y =
    typeof target === "string"
      ? document.getElementById(target)?.offsetTop ?? 0
      : target;
  const finalY = y - (opts?.offset ?? 0);
  const l = getLenis();
  if (l) {
    l.scrollTo(finalY, {
      duration: opts?.duration,
      easing: (t: number) => 1 - Math.pow(1 - t, 3),
      offset: opts?.offset,
    });
  } else {
    window.scrollTo({ top: finalY, behavior: "smooth" });
  }
}

/* Hook so components can read the Lenis instance. */
export function useLenis(): Lenis | null {
  return lenis;
}

export { ScrollTrigger, gsap };
