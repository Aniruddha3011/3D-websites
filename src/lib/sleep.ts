/* KTM Bikeville — sleeping sections & entrance cue system (prompts 3 & 4). */

let preloaderDone = false;
const preloaderListeners = new Set<() => void>();

export function isPreloaderDone(): boolean {
  return preloaderDone;
}

export function markPreloaderDone(): void {
  if (preloaderDone) return;
  preloaderDone = true;
  preloaderListeners.forEach((fn) => fn());
  preloaderListeners.clear();
  window.dispatchEvent(new CustomEvent("ktm:preloader-done"));
}

export function onPreloaderDone(fn: () => void): () => void {
  if (preloaderDone) {
    fn();
    return () => {};
  }
  preloaderListeners.add(fn);
  return () => preloaderListeners.delete(fn);
}

/**
 * Watch all <section> and <footer> elements and toggle `.asleep` when
 * more than 10% out of view so CSS decorative loops pause automatically.
 */
export function initSleepObserver(): () => void {
  if (typeof IntersectionObserver === "undefined") return () => {};

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.remove("asleep");
        } else {
          entry.target.classList.add("asleep");
        }
      }
    },
    { rootMargin: "10% 0px 10% 0px", threshold: 0.01 }
  );

  const targets = document.querySelectorAll("section, footer");
  targets.forEach((el) => observer.observe(el));

  return () => observer.disconnect();
}

export function isTouchDevice(): boolean {
  if (typeof window === "undefined") return false;
  return "ontouchstart" in window || navigator.maxTouchPoints > 0;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
