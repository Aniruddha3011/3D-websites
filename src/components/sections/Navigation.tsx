"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ScrollTrigger, scrollTo } from "@/lib/scroll";
import { cartStore } from "@/lib/store";
import { BIKES, MENU_LINKS } from "@/lib/bikes";
import { Button } from "@/components/ui/Button";
import "./Navigation.css";

export default function Navigation() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [bikesOpen, setBikesOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>("home");
  const [badge, setBadge] = useState(0);
  const [hidden, setHidden] = useState(false);
  const [compact, setCompact] = useState(false);

  const linksWrapRef = useRef<HTMLDivElement>(null);
  const linkRefs = useRef<Record<string, HTMLElement | null>>({});
  const [activePill, setActivePill] = useState({ left: 0, width: 0, opacity: 0 });
  const [hoverPill, setHoverPill] = useState({ left: 0, width: 0, opacity: 0 });

  const lastY = useRef(0);
  const menuClickLockUntil = useRef(0);
  const closeBikesTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Scroll state: compact after 24px, hide on down after 320px, progress bar
  useEffect(() => {
    const progressEl = document.querySelector<HTMLElement>("[data-nav-progress]");
    let raf = 0;

    const update = () => {
      raf = 0;
      const y = window.scrollY || document.documentElement.scrollTop || 0;
      const dy = y - lastY.current;
      lastY.current = y;

      setCompact(y > 24);
      const locked = performance.now() < menuClickLockUntil.current;
      if (y > 320 && dy > 2 && !menuOpen && !bikesOpen && !locked) {
        setHidden(true);
      } else if (dy < -2 || y <= 320) {
        setHidden(false);
      }

      if (progressEl) {
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        progressEl.style.transform = `scaleX(${Math.min(1, Math.max(0, y / max))})`;
      }
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    update();
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [menuOpen, bikesOpen]);

  // Active section detection via ScrollTrigger (top passes 45% of screen height)
  useEffect(() => {
    const triggers: ScrollTrigger[] = [];
    const sectionMap: { id: string; selector: string }[] = [
      { id: "home", selector: "#hero" },
      { id: "bikes", selector: "#showroom" },
      { id: "riders", selector: "#riders" },
      { id: "types", selector: "#types" },
      { id: "engineering", selector: "#engineering" },
      { id: "blogs", selector: "#reels" },
      { id: "trade", selector: "#trade" },
      { id: "contact", selector: "#footer" },
    ];

    sectionMap.forEach(({ id, selector }) => {
      const el = document.querySelector(selector);
      if (!el) return;
      triggers.push(
        ScrollTrigger.create({
          trigger: el,
          start: "top 45%",
          end: "bottom 45%",
          onEnter: () => setActiveId(id),
          onEnterBack: () => setActiveId(id),
        })
      );
    });

    return () => triggers.forEach((t) => t.kill());
  }, []);

  // Measure active pill position
  const syncActivePill = useCallback(() => {
    const el = linkRefs.current[activeId];
    const wrap = linksWrapRef.current;
    if (!el || !wrap) return;
    setActivePill({
      left: el.offsetLeft,
      width: el.offsetWidth,
      opacity: 1,
    });
  }, [activeId]);

  useEffect(() => {
    syncActivePill();
    window.addEventListener("resize", syncActivePill);
    return () => window.removeEventListener("resize", syncActivePill);
  }, [syncActivePill]);

  // Cart badge
  useEffect(() => {
    const update = () => setBadge(cartStore.get().items.length);
    update();
    return cartStore.subscribe(update);
  }, []);

  // Lock page scroll when mobile sheet is open
  useEffect(() => {
    if (!menuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [menuOpen]);

  const navigateTo = useCallback((href: string) => {
    menuClickLockUntil.current = performance.now() + 1700;
    setHidden(false);
    setMenuOpen(false);
    setBikesOpen(false);
    const id = href.replace("#", "");
    if (id === "hero") {
      scrollTo(0, { duration: 1.2 });
    } else {
      scrollTo(id, { duration: 1.2 });
    }
  }, []);

  const openBike = useCallback((bikeId: string) => {
    setBikesOpen(false);
    setMenuOpen(false);
    window.dispatchEvent(new CustomEvent("ktm:open-bike", { detail: { bikeId } }));
  }, []);

  const handleLinkEnter = (id: string) => {
    const el = linkRefs.current[id];
    if (!el) return;
    setHoverPill({ left: el.offsetLeft, width: el.offsetWidth, opacity: 1 });
  };

  const handleBikesEnter = () => {
    if (closeBikesTimer.current) clearTimeout(closeBikesTimer.current);
    setBikesOpen(true);
  };

  const handleBikesLeave = () => {
    closeBikesTimer.current = setTimeout(() => setBikesOpen(false), 160);
  };

  return (
    <header className={`nav-root ${compact ? "is-compact" : ""} ${hidden ? "is-hidden" : ""}`}>
      <nav className="nav-pill" aria-label="Main navigation">
        <button
          type="button"
          className="nav-logo"
          onClick={() => navigateTo("#hero")}
          aria-label="KTM Bikeville Home"
        >
          <span className="nav-logo-ktm">KTM</span>
          <span className="nav-logo-text">BIKEVILLE</span>
        </button>

        <div
          ref={linksWrapRef}
          className="nav-links"
          onMouseLeave={() => setHoverPill((p) => ({ ...p, opacity: 0 }))}
        >
          <span
            className="nav-active-pill"
            style={{
              left: activePill.left,
              width: activePill.width,
              opacity: activePill.opacity,
            }}
            aria-hidden="true"
          />
          <span
            className="nav-hover-pill"
            style={{
              left: hoverPill.left,
              width: hoverPill.width,
              opacity: hoverPill.opacity,
            }}
            aria-hidden="true"
          />

          {MENU_LINKS.map((link) => {
            const isActive = activeId === link.id;
            if (link.id === "bikes") {
              return (
                <div
                  key={link.id}
                  className="nav-bikes-wrap"
                  onMouseEnter={handleBikesEnter}
                  onMouseLeave={handleBikesLeave}
                >
                  <button
                    type="button"
                    ref={(el) => {
                      linkRefs.current[link.id] = el;
                    }}
                    className={`nav-link ${isActive ? "is-active" : ""}`}
                    onMouseEnter={() => handleLinkEnter(link.id)}
                    onClick={() => navigateTo(link.href)}
                    aria-expanded={bikesOpen}
                  >
                    {link.label} <span aria-hidden="true">▾</span>
                  </button>

                  {bikesOpen && (
                    <div className="nav-bikes-panel" role="menu">
                      {BIKES.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          role="menuitem"
                          className="nav-bike-row"
                          onClick={() => openBike(b.id)}
                        >
                          <span className="nav-bike-name">{b.name}</span>
                          <span className="nav-bike-price">{b.priceLabel}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <button
                key={link.id}
                type="button"
                ref={(el) => {
                  linkRefs.current[link.id] = el;
                }}
                className={`nav-link ${isActive ? "is-active" : ""}`}
                onMouseEnter={() => handleLinkEnter(link.id)}
                onClick={() => navigateTo(link.href)}
              >
                {link.label}
              </button>
            );
          })}
        </div>

        <div className="nav-actions">
          <button
            type="button"
            className="nav-icon-btn"
            aria-label="Open shopping cart"
            onClick={() => cartStore.setOpen(true)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="9" cy="21" r="1" />
              <circle cx="20" cy="21" r="1" />
              <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
            </svg>
            {badge > 0 && (
              <span key={badge} className="nav-badge">
                {badge}
              </span>
            )}
          </button>

          <button
            type="button"
            className="nav-icon-btn nav-account-btn"
            aria-label="Rider profile"
            onClick={() => navigateTo("#footer")}
          >
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </button>

          <div className="nav-test-ride-wrap">
            <Button
              label="Test ride"
              variant="orange"
              onClick={() => navigateTo("#footer")}
            />
          </div>

          <button
            type="button"
            className="nav-menu-toggle"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen(true)}
          >
            ☰
          </button>
        </div>

        <div className="nav-progress-track" aria-hidden="true">
          <div data-nav-progress className="nav-progress-fill" />
        </div>
      </nav>

      {menuOpen && (
        <div className="nav-sheet" role="dialog" aria-modal="true" aria-label="Mobile menu">
          <div className="nav-sheet-head">
            <span className="nav-logo">
              <span className="nav-logo-ktm">KTM</span>
              <span className="nav-logo-text" style={{ color: "var(--warm-white)" }}>
                BIKEVILLE
              </span>
            </span>
            <button
              type="button"
              className="nav-sheet-close"
              aria-label="Close menu"
              onClick={() => setMenuOpen(false)}
            >
              ✕
            </button>
          </div>

          <div className="nav-sheet-links">
            {MENU_LINKS.map((link, idx) => (
              <button
                key={link.id}
                type="button"
                className="nav-sheet-link"
                onClick={() => navigateTo(link.href)}
              >
                <span className="nav-sheet-num">{String(idx + 1).padStart(2, "0")}</span>
                <span className="nav-sheet-label">{link.label}</span>
              </button>
            ))}
          </div>

          <div className="nav-sheet-foot">
            <Button
              label="Book a test ride"
              variant="orange"
              onClick={() => navigateTo("#footer")}
            />
          </div>
        </div>
      )}
    </header>
  );
}
