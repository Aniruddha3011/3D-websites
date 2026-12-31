"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, ScrollTrigger } from "@/lib/scroll";
import { markPreloaderDone } from "@/lib/sleep";
import "./Preloader.css";

export default function Preloader() {
  const ref = useRef<HTMLDivElement>(null);
  const [removed, setRemoved] = useState(false);

  useEffect(() => {
    const container = ref.current;
    if (!container) return;
    const root = document.documentElement;
    const body = document.body;

    root.style.overflow = "hidden";
    root.style.touchAction = "none";
    body.style.overflow = "hidden";

    const logoMark = container.querySelector<HTMLElement>("[data-logo-mark]");
    const logoText = container.querySelector<HTMLElement>("[data-logo-text]");
    const barFill = container.querySelector<HTMLElement>("[data-bar-fill]");

    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      gsap
        .timeline()
        .to(container, { opacity: 0, duration: 0.6, ease: "power3.inOut" })
        .call(() => {
          root.style.overflow = "";
          root.style.touchAction = "";
          body.style.overflow = "";
          setRemoved(true);
          markPreloaderDone();
          ScrollTrigger.refresh();
          window.dispatchEvent(new Event("resize"));
        });
    };

    const film = gsap.timeline({ onComplete: finish });
    if (logoMark) {
      film.fromTo(
        logoMark,
        { scale: 0.4, opacity: 0, rotation: -12 },
        { duration: 0.9, scale: 1, opacity: 1, rotation: 0, ease: "power3.out" },
        0
      );
    }
    if (logoText) {
      film.fromTo(
        logoText,
        { y: 28, opacity: 0 },
        { duration: 0.9, y: 0, opacity: 1, ease: "power3.out" },
        0.18
      );
    }
    if (barFill) {
      film.to(barFill, { scaleX: 1, duration: 1.7, ease: "power2.inOut" }, 0.1);
    }

    const hardTimer = setTimeout(() => {
      if (!finished) finish();
    }, 2800);

    return () => {
      clearTimeout(hardTimer);
      film.kill();
      root.style.overflow = "";
      root.style.touchAction = "";
      body.style.overflow = "";
    };
  }, []);

  if (removed) return null;

  return (
    <div ref={ref} className="preloader" aria-label="Loading KTM Bikeville">
      <div className="preloader-inner">
        <div className="preloader-logo">
          <span data-logo-mark className="preloader-mark">
            KTM
          </span>
          <span data-logo-text className="preloader-text">
            BIKEVILLE
          </span>
        </div>
        <div className="preloader-bar-track" aria-hidden="true">
          <div data-bar-fill className="preloader-bar-fill" />
        </div>
      </div>
    </div>
  );
}
