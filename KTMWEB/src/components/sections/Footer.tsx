"use client";

import { useEffect, useRef, useState } from "react";
import { MENU_LINKS } from "@/lib/bikes";
import { ScrollTrigger, scrollTo } from "@/lib/scroll";
import { cartStore } from "@/lib/store";
import { Button } from "@/components/ui/Button";
import "./Footer.css";

export default function FooterSection() {
  const secRef = useRef<HTMLElement>(null);
  const [arrived, setArrived] = useState(false);
  const [revving, setRevving] = useState(false);

  useEffect(() => {
    const sec = secRef.current;
    if (!sec) return;
    const st = ScrollTrigger.create({
      trigger: sec,
      start: "top 70%",
      once: true,
      onEnter: () => setArrived(true),
    });
    return () => st.kill();
  }, []);

  return (
    <footer ref={secRef} id="footer" className="footer-section">
      <div className="footer-plate">
        <span className="footer-bolt footer-bolt--left" aria-hidden="true" />
        <span className="footer-bolt footer-bolt--right" aria-hidden="true" />

        <div className="footer-hero-row">
          <div>
            <div className="footer-headline-wrap">
              <h2 className="footer-headline">
                Ride the thrill.
                <br />
                Own the <span className="footer-chrome">road.</span>
              </h2>
            </div>

            <p className="footer-sub">
              Come down to the showroom in Pune and take one out.
            </p>

            <div
              className="footer-cta-wrap"
              onMouseEnter={() => arrived && setRevving(true)}
              onMouseLeave={() => setRevving(false)}
              onFocus={() => arrived && setRevving(true)}
              onBlur={() => setRevving(false)}
            >
              <Button
                label="Book a test ride"
                variant="dark"
                arrowDir="up-right"
                onClick={() => cartStore.setOpen(true)}
              />
            </div>
          </div>

          <div className="footer-bike-stage">
            <div
              className={`footer-bike-wrap ${revving ? "is-wheelie" : ""}`}
              style={{
                transform: arrived
                  ? revving
                    ? "translateX(0) rotate(-14deg) translateY(-6px)"
                    : "translateX(0) rotate(0deg)"
                  : "translateX(-90vw)",
                transition: arrived
                  ? revving
                    ? "transform 0.55s var(--ease)"
                    : "transform 0.65s cubic-bezier(0.34, 1.56, 0.64, 1)"
                  : "transform 1.8s var(--ease)",
              }}
            >
              <img
                src="/assets/bikes/rc390-official.png"
                alt="KTM RC 390"
                className="footer-bike-img"
                loading="lazy"
              />
            </div>
          </div>
        </div>

        <div className={`footer-road ${revving ? "is-running" : ""}`} aria-hidden="true">
          <div className="footer-road-dashes">
            {Array.from({ length: 24 }).map((_, i) => (
              <span key={i} className="footer-road-dash" />
            ))}
          </div>
        </div>

        <div className="footer-grid">
          <div>
            <h3 className="footer-col-title">Explore</h3>
            <div className="footer-links-grid">
              {MENU_LINKS.filter((l) => l.id !== "contact").map((l) => (
                <button
                  key={l.id}
                  type="button"
                  className="footer-link-btn"
                  onClick={() => {
                    const id = l.href.replace("#", "");
                    scrollTo(id === "hero" ? 0 : id, { duration: 1.2 });
                  }}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="footer-col-title">Showroom</h3>
            <p className="footer-text">
              KTM Bikeville Showroom
              <br />
              FC Road, Shivajinagar
              <br />
              Pune, MH 411004
            </p>
          </div>

          <div>
            <h3 className="footer-col-title">Opening hours</h3>
            <p className="footer-text">
              Mon – Fri &nbsp; 9am – 8pm
              <br />
              Sat – Sun &nbsp; 10am – 6pm
            </p>
          </div>

          <div>
            <h3 className="footer-col-title">Say hello</h3>
            <a href="mailto:hello@ktmbikeville.com" className="footer-text" style={{ textDecoration: "underline" }}>
              hello@ktmbikeville.com
            </a>
            <div className="footer-socials">
              <a href="#footer" className="footer-social-btn" aria-label="Instagram">IG</a>
              <a href="#footer" className="footer-social-btn" aria-label="Facebook">FB</a>
              <a href="#footer" className="footer-social-btn" aria-label="X">X</a>
            </div>
          </div>
        </div>

        <div className="footer-bottom-bar">
          <span>© 2026 KTM Bikeville Pune. All rights reserved.</span>
          <button
            type="button"
            className="footer-link-btn"
            onClick={() => scrollTo(0, { duration: 1.4 })}
          >
            Back to top ↑
          </button>
        </div>
      </div>
    </footer>
  );
}
