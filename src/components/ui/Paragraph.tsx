"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { isPreloaderDone, isTouchDevice, onPreloaderDone, prefersReducedMotion } from "@/lib/sleep";
import "./Paragraph.css";

interface ParagraphProps {
  text: string;
  className?: string;
  active?: boolean;
}

export default function Paragraph({ text, className = "", active }: ParagraphProps) {
  const ref = useRef<HTMLParagraphElement>(null);
  const [shown, setShown] = useState(false);
  const [touch, setTouch] = useState(false);
  const words = useMemo(() => text.trim().split(/\s+/), [text]);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      setTouch(isTouchDevice() || prefersReducedMotion());
    });
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    const el = ref.current;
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

  if (touch) {
    return (
      <p ref={ref} className={`para para-touch ${shown ? "is-in" : "is-hidden"} ${className}`}>
        {text}
      </p>
    );
  }

  return (
    <p ref={ref} className={`para ${className}`}>
      {words.map((w, i) => (
        <span key={i}>
          <span
            className={`para-word ${shown ? "is-in" : "is-hidden"}`}
            style={{ transitionDelay: shown ? `${i * 24}ms` : "0ms" }}
          >
            {w}
          </span>
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </p>
  );
}
