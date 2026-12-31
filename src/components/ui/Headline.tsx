"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { isPreloaderDone, isTouchDevice, onPreloaderDone, prefersReducedMotion } from "@/lib/sleep";
import "./Headline.css";

interface HeadlineProps {
  text: string;
  as?: "h1" | "h2" | "h3" | "h4" | "p" | "div";
  className?: string;
  /** Optional controlled active state (e.g. hero message or caption). */
  active?: boolean;
  /** Color when heated up (default --hot). */
  hotColor?: string;
  /** Run an automatic sweep pass once after entrance. */
  autoPass?: boolean;
}

export default function Headline({
  text,
  as: Tag = "h2",
  className = "",
  active,
  hotColor = "var(--hot)",
  autoPass = false,
}: HeadlineProps) {
  const rootRef = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);
  const [touch, setTouch] = useState(false);

  const words = useMemo(() => text.trim().split(/\s+/), [text]);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setTouch(isTouchDevice() || prefersReducedMotion());
    });
    return () => cancelAnimationFrame(id);
  }, []);

  // Watch entrance cue: preloader done + in view + optional parent active.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      const id = requestAnimationFrame(() => setShown(true));
      return () => cancelAnimationFrame(id);
    }

    let seen = false;
    const due = active === undefined ? true : active;

    const check = () => {
      if (!seen || !due || !isPreloaderDone()) return;
      setShown(true);
    };

    if (active === false) {
      const id = requestAnimationFrame(() => setShown(false));
      return () => cancelAnimationFrame(id);
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            seen = true;
            check();
          }
        }
      },
      { threshold: 0.05 }
    );
    io.observe(el);

    const offPre = onPreloaderDone(check);
    check();

    return () => {
      io.disconnect();
      offPre();
    };
  }, [active]);

  // Desktop cursor proximity widening + last-word pull-away rest width.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || touch) return;

    const letterEls = Array.from(el.querySelectorAll<HTMLElement>("[data-letter]"));
    if (letterEls.length === 0) return;

    let mouseX = -9999;
    let mouseY = -9999;
    let hovering = false;
    let raf = 0;
    let lastScrollTime = 0;

    const onScroll = () => {
      lastScrollTime = performance.now();
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    // Precompute rest widths: last word goes from 50% to 125% (^1.5)
    const lastWordIdx = words.length - 1;
    const restWidths = letterEls.map((l) => {
      const wi = Number(l.dataset.wi);
      const li = Number(l.dataset.li);
      const wlen = Number(l.dataset.wlen);
      if (wi === lastWordIdx && wlen > 1) {
        const t = li / (wlen - 1);
        return 50 + 75 * Math.pow(t, 1.5);
      }
      return 62;
    });

    letterEls.forEach((l, i) => {
      l.style.fontVariationSettings = `"wght" 900, "wdth" ${restWidths[i].toFixed(1)}`;
    });

    const opens = new Float32Array(letterEls.length);

    let passStart = autoPass && shown ? performance.now() : -1;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (!hovering && passStart < 0 && opens.every((v) => v < 0.005)) return;
      if (now - lastScrollTime < 120 && !hovering && passStart < 0) return;

      const boxes = letterEls.map((l) => l.getBoundingClientRect());
      let passProgress = -1;
      if (passStart >= 0) {
        passProgress = (now - passStart) / 1150;
        if (passProgress > 1.2) passStart = -1;
      }

      const rootBox = el.getBoundingClientRect();
      const passX = rootBox.left + rootBox.width * passProgress;

      letterEls.forEach((l, i) => {
        const b = boxes[i];
        const cx = b.left + b.width / 2;
        const cy = b.top + b.height / 2;
        const reach = Math.max(40, b.height * 1.15);

        let a = 0;
        if (hovering) {
          const dist = Math.hypot(mouseX - cx, mouseY - cy);
          a = Math.max(0, 1 - dist / reach);
          a = a * a * (3 - 2 * a);
        }

        let pBell = 0;
        if (passStart >= 0) {
          const pd = Math.abs(passX - cx);
          pBell = Math.max(0, 1 - pd / (reach * 1.4));
          pBell = pBell * pBell * (3 - 2 * pBell);
        }

        const goal = Math.max(a, pBell);
        const rate = goal > opens[i] ? 0.25 : 0.08;
        opens[i] += (goal - opens[i]) * rate;

        const o = opens[i];
        const wdth = restWidths[i] + o * (125 - restWidths[i]);
        l.style.fontVariationSettings = `"wght" 900, "wdth" ${wdth.toFixed(1)}`;
        l.style.color = o > 0.12 ? hotColor : "";
      });
    };

    const onMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;
      hovering = true;
    };
    const onLeave = () => {
      hovering = false;
    };

    el.addEventListener("mousemove", onMove);
    el.addEventListener("mouseleave", onLeave);
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      el.removeEventListener("mousemove", onMove);
      el.removeEventListener("mouseleave", onLeave);
    };
  }, [touch, words, shown, hotColor, autoPass]);

  let letterCounter = 0;

  return (
    <Tag ref={rootRef as React.RefObject<never>} className={`headline ${className}`}>
      {words.map((word, wi) => {
        const chars = Array.from(word);
        return (
          <span key={wi} className="headline-word">
            {touch ? (
              <span
                className={`headline-touch-word ${shown ? "is-in" : "is-hidden"}`}
                style={{ transitionDelay: `${wi * 45}ms` }}
              >
                {word}
              </span>
            ) : (
              chars.map((ch, li) => {
                const delay = letterCounter * 26;
                letterCounter++;
                return (
                  <span
                    key={li}
                    data-letter
                    data-wi={wi}
                    data-li={li}
                    data-wlen={chars.length}
                    className={`headline-letter ${shown ? "is-in" : "is-hidden"}`}
                    style={{ transitionDelay: shown ? `${delay}ms` : "0ms" }}
                  >
                    {ch}
                  </span>
                );
              })
            )}
            {wi < words.length - 1 ? "\u00A0" : ""}
          </span>
        );
      })}
    </Tag>
  );
}
