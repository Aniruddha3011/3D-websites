"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BIKES } from "@/lib/bikes";
import { getLenis } from "@/lib/scroll";
import { prefersReducedMotion } from "@/lib/sleep";
import Headline from "@/components/ui/Headline";
import Paragraph from "@/components/ui/Paragraph";
import { Button, IconButton } from "@/components/ui/Button";
import "./Reels.css";

interface ReelItem {
  id: string;
  tag: string;
  dur: string;
  sec: number;
  title: string;
  place: string;
  story: string;
  img: string;
  bikeId: string;
  matchLabel: "Filmed on" | "Closest match";
}

const BASE_REELS: ReelItem[] = [
  {
    id: "super-duke",
    tag: "Up close",
    dur: "0:17",
    sec: 17,
    title: "Super Duke, piece by piece",
    place: "atharva_outrider",
    story: "Walk-around at dusk: trellis frame, forged wheels, and the unmistakable LC8 bark.",
    img: "/assets/riders/rider-4.jpg",
    bikeId: "ktm-1390-super-duke-r",
    matchLabel: "Filmed on",
  },
  {
    id: "burnout",
    tag: "Burnout",
    dur: "0:14",
    sec: 14,
    title: "Upside down burnout",
    place: "Workshop yard",
    story: "Warm rubber, steady throttle, and smoke curling past the orange trellis.",
    img: "/assets/riders/rider-1.jpg",
    bikeId: "ktm-390-enduro-r",
    matchLabel: "Closest match",
  },
  {
    id: "open-road",
    tag: "Open road",
    dur: "0:18",
    sec: 18,
    title: "Grey sky, red helmet",
    place: "atharva_outrider",
    story: "Early morning highway run before traffic wakes up. Pure wind and twin-cylinder pull.",
    img: "/assets/riders/rider-3.jpg",
    bikeId: "ktm-1290-super-adventure-s",
    matchLabel: "Closest match",
  },
  {
    id: "wheelie",
    tag: "Wheelie",
    dur: "0:13",
    sec: 13,
    title: "One wheel will do",
    place: "Country lane",
    story: "It rolls past the fields, lifts the front and leaves it there. The last pass goes right by the lens.",
    img: "/assets/riders/rider-2.jpg",
    bikeId: "ktm-350-exc-f",
    matchLabel: "Closest match",
  },
];

const WHEEL_CARDS = [...BASE_REELS, ...BASE_REELS, ...BASE_REELS];

export default function Reels() {
  const secRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [paused, setPaused] = useState(false);
  const [centerIdx, setCenterIdx] = useState(0);
  const [viewerIdx, setViewerIdx] = useState<number | null>(null);
  const [viewerPaused, setViewerPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [viewerProg, setViewerProg] = useState(0);
  const [pullY, setPullY] = useState(0);

  const posRef = useRef(0);
  const goalRef = useRef<number | null>(null);
  const draggingRef = useRef(false);
  const dragMovedRef = useRef(false);
  const hoveringRef = useRef(false);
  const restUntilRef = useRef(0);
  const lastCenterRef = useRef(0);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const ringRef = useRef<SVGCircleElement>(null);

  // Wheel animation loop
  useEffect(() => {
    const sec = secRef.current;
    if (!sec) return;
    let raf = 0;
    let last = performance.now();
    let driftAccum = 0;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (sec.classList.contains("asleep") || viewerIdx !== null) return;

      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (!draggingRef.current) {
        if (goalRef.current !== null) {
          const diff = goalRef.current - posRef.current;
          posRef.current += diff * (1 - Math.exp(-7 * dt));
          if (Math.abs(diff) < 0.004) {
            posRef.current = goalRef.current;
            goalRef.current = null;
            restUntilRef.current = now + 2500;
          }
        } else if (!paused && !hoveringRef.current && now > restUntilRef.current && !prefersReducedMotion()) {
          posRef.current += 0.13 * dt;
          driftAccum = (driftAccum + 0.13 * dt) % 1;
        }
      }

      const N = WHEEL_CARDS.length;
      const p = ((posRef.current % N) + N) % N;
      const rounded = Math.round(p) % N;
      const nextCenter = rounded % BASE_REELS.length;
      if (nextCenter !== lastCenterRef.current) {
        lastCenterRef.current = nextCenter;
        setCenterIdx(nextCenter);
      }

      if (ringRef.current) {
        const dash = 150.8;
        ringRef.current.style.strokeDashoffset = String(dash * (1 - (driftAccum % 1)));
      }

      const cardW = Math.min(275, Math.max(200, window.innerWidth * 0.19));
      WHEEL_CARDS.forEach((_, idx) => {
        const el = cardRefs.current[idx];
        if (!el) return;
        let o = idx - p;
        if (o > N / 2) o -= N;
        if (o < -N / 2) o += N;

        const absO = Math.abs(o);
        if (absO > 4.5) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          return;
        }

        const x = Math.sign(o) * 1.12 * Math.pow(absO, 1.055) * cardW;
        const z = -0.4 * Math.pow(absO, 1.4) * 260;
        const rotY = Math.sign(o) * Math.min(absO * 9, 45);
        const scale = Math.max(0.76, 1 - absO * 0.06);

        el.style.opacity = "1";
        el.style.pointerEvents = "auto";
        el.style.zIndex = String(Math.round(50 - absO * 10));
        el.style.transform = `translate3d(${x.toFixed(1)}px, 0, ${z.toFixed(1)}px) rotateY(${rotY.toFixed(1)}deg) scale(${scale.toFixed(3)})`;
      });
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, viewerIdx]);

  // Dragging & flick on wheel
  const dragStartX = useRef(0);
  const dragStartPos = useRef(0);
  const lastDragX = useRef(0);
  const velRef = useRef(0);

  const onPointerDown = (e: React.PointerEvent) => {
    draggingRef.current = true;
    dragMovedRef.current = false;
    dragStartX.current = e.clientX;
    lastDragX.current = e.clientX;
    dragStartPos.current = posRef.current;
    velRef.current = 0;
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!draggingRef.current) return;
    const dx = e.clientX - dragStartX.current;
    if (Math.abs(dx) > 6) dragMovedRef.current = true;
    const cardW = Math.min(275, Math.max(200, window.innerWidth * 0.19));
    posRef.current = dragStartPos.current - dx / cardW;
    velRef.current = -(e.clientX - lastDragX.current) / cardW;
    lastDragX.current = e.clientX;
  };

  const onPointerUp = () => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    goalRef.current = Math.round(posRef.current + velRef.current * 4);
  };

  const stepWheel = (dir: number) => {
    goalRef.current = Math.round(posRef.current) + dir;
  };

  // Viewer dialog open/close
  const openViewer = (reelIdx: number) => {
    if (dragMovedRef.current) return;
    setViewerIdx(reelIdx);
    setViewerPaused(false);
    setViewerProg(0);
    setPullY(0);
    const lenis = getLenis();
    if (lenis) lenis.stop();
    dialogRef.current?.showModal();
  };

  const closeViewer = useCallback(() => {
    dialogRef.current?.close();
    setViewerIdx(null);
    setPullY(0);
    const lenis = getLenis();
    if (lenis) lenis.start();
  }, []);

  // Viewer progress timer + auto-advance
  useEffect(() => {
    if (viewerIdx === null || viewerPaused) return;
    const reel = BASE_REELS[viewerIdx];
    const start = performance.now() - viewerProg * reel.sec * 1000;
    let raf = 0;
    const tick = (now: number) => {
      const p = (now - start) / (reel.sec * 1000);
      if (p >= 1) {
        setViewerIdx((i) => (i === null ? null : (i + 1) % BASE_REELS.length));
        setViewerProg(0);
        return;
      }
      setViewerProg(p);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [viewerIdx, viewerPaused]);

  // Viewer keyboard controls
  useEffect(() => {
    if (viewerIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeViewer();
      else if (e.key === "ArrowRight") {
        setViewerIdx((i) => (i === null ? null : (i + 1) % BASE_REELS.length));
        setViewerProg(0);
      } else if (e.key === "ArrowLeft") {
        setViewerIdx((i) => (i === null ? null : (i - 1 + BASE_REELS.length) % BASE_REELS.length));
        setViewerProg(0);
      } else if (e.key === " ") {
        e.preventDefault();
        setViewerPaused((p) => !p);
      } else if (e.key.toLowerCase() === "m") {
        setMuted((m) => !m);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [viewerIdx, closeViewer]);

  // Viewer touch/pointer gestures (hold, pull down, tap thirds, swipe)
  const vStart = useRef<{ x: number; y: number; t: number } | null>(null);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdingRef = useRef(false);

  const onViewerDown = (e: React.PointerEvent) => {
    vStart.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    holdingRef.current = false;
    holdTimer.current = setTimeout(() => {
      holdingRef.current = true;
      setViewerPaused(true);
    }, 220);
  };

  const onViewerMove = (e: React.PointerEvent) => {
    if (!vStart.current) return;
    const dy = e.clientY - vStart.current.y;
    const dx = e.clientX - vStart.current.x;
    if (Math.hypot(dx, dy) > 10 && holdTimer.current) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
    if (dy > 10 && Math.abs(dy) > Math.abs(dx)) {
      setPullY(dy);
    }
  };

  const onViewerUp = (e: React.PointerEvent) => {
    if (holdTimer.current) {
      clearTimeout(holdTimer.current);
      holdTimer.current = null;
    }
    if (!vStart.current) return;
    const dy = e.clientY - vStart.current.y;
    const dx = e.clientX - vStart.current.x;
    vStart.current = null;

    if (holdingRef.current) {
      setViewerPaused(false);
      return;
    }
    if (dy > 110) {
      closeViewer();
      return;
    }
    setPullY(0);
    if (Math.abs(dx) > 45) {
      const dir = dx < 0 ? 1 : -1;
      setViewerIdx((i) => (i === null ? null : (i + dir + BASE_REELS.length) % BASE_REELS.length));
      setViewerProg(0);
      return;
    }
    if (Math.hypot(dx, dy) < 10) {
      const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
      const relX = (e.clientX - rect.left) / rect.width;
      if (relX < 0.33) {
        setViewerIdx((i) => (i === null ? null : (i - 1 + BASE_REELS.length) % BASE_REELS.length));
        setViewerProg(0);
      } else if (relX > 0.67) {
        setViewerIdx((i) => (i === null ? null : (i + 1) % BASE_REELS.length));
        setViewerProg(0);
      } else {
        setViewerPaused((p) => !p);
      }
    }
  };

  const activeReel = viewerIdx !== null ? BASE_REELS[viewerIdx] : null;
  const prevReel = viewerIdx !== null ? BASE_REELS[(viewerIdx - 1 + BASE_REELS.length) % BASE_REELS.length] : null;
  const nextReel = viewerIdx !== null ? BASE_REELS[(viewerIdx + 1) % BASE_REELS.length] : null;
  const matchedBike = activeReel ? BIKES.find((b) => b.id === activeReel.bikeId) : null;

  return (
    <section ref={secRef} id="reels" className="reels-section">
      <div className="reels-head">
        <Headline text="Rider blogs" as="h2" className="reels-title" />

        <div className="reels-head-right">
          <Paragraph
            text="Wheelies, burnouts and long empty roads, from KTM riders. Tap a reel to watch it with the sound on."
            className="reels-sub"
          />

          <div className="reels-controls">
            <IconButton job="prev" ariaLabel="Previous reel" onClick={() => stepWheel(-1)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </IconButton>

            <div className="reels-pause-wrap">
              <svg className="reels-pause-ring" width="52" height="52" viewBox="0 0 52 52" aria-hidden="true">
                <circle
                  ref={ringRef}
                  cx="26"
                  cy="26"
                  r="24"
                  fill="none"
                  stroke="#ff6600"
                  strokeWidth="2"
                  strokeDasharray="150.8"
                  strokeDashoffset="150.8"
                />
              </svg>
              <IconButton
                job="pause"
                ariaLabel={paused ? "Resume wheel" : "Pause wheel"}
                onClick={() => setPaused((p) => !p)}
              >
                {paused ? "▶" : "❚❚"}
              </IconButton>
            </div>

            <IconButton job="next" ariaLabel="Next reel" onClick={() => stepWheel(1)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </IconButton>
          </div>
        </div>
      </div>

      <div
        ref={stageRef}
        className="reels-wheel-stage"
        onMouseEnter={() => {
          hoveringRef.current = true;
        }}
        onMouseLeave={() => {
          hoveringRef.current = false;
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {WHEEL_CARDS.map((card, idx) => {
          const isCenter = idx % BASE_REELS.length === centerIdx;
          return (
            <div
              key={`${card.id}-${idx}`}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              className={`reel-card ${isCenter ? "is-center" : ""}`}
              onClick={() => openViewer(idx % BASE_REELS.length)}
              role="button"
              tabIndex={0}
              aria-label={`Watch ${card.title}`}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  openViewer(idx % BASE_REELS.length);
                }
              }}
            >
              <img src={card.img} alt={card.title} className="reel-card-img" loading="lazy" />
              <div className="reel-card-grad" />
              <div className="reel-card-top">
                <span className="reel-tag">{card.tag}</span>
                <span className="reel-dur">{card.dur}</span>
              </div>
              {isCenter && (
                <div className="reel-play-badge" aria-hidden="true">
                  ▶
                </div>
              )}
              <div className="reel-card-foot">
                <div className="reel-card-title">{card.title}</div>
                <div className="reel-card-place">{card.place}</div>
              </div>
              {isCenter && (
                <div className="reel-card-bar" aria-hidden="true">
                  <div className="reel-card-bar-fill" style={{ width: "38%" }} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <dialog ref={dialogRef} className="reel-dialog" aria-label="Reel viewer">
        {activeReel && (
          <>
            <img src={activeReel.img} alt="" className="reel-viewer-bg" aria-hidden="true" />
            <div className="reel-viewer-stage">
              {prevReel && (
                <button
                  type="button"
                  className="reel-side-preview"
                  onClick={() => {
                    setViewerIdx((viewerIdx! - 1 + BASE_REELS.length) % BASE_REELS.length);
                    setViewerProg(0);
                  }}
                >
                  <img src={prevReel.img} alt={prevReel.title} />
                  <span className="reel-side-title">{prevReel.title}</span>
                </button>
              )}

              <div
                className="reel-main-card"
                style={{
                  transform: pullY > 0 ? `translateY(${pullY}px) scale(${Math.max(0.84, 1 - pullY / 900)})` : undefined,
                }}
                onPointerDown={onViewerDown}
                onPointerMove={onViewerMove}
                onPointerUp={onViewerUp}
              >
                <img src={activeReel.img} alt={activeReel.title} className="reel-main-img" />

                <div className="reel-main-top" onPointerDown={(e) => e.stopPropagation()}>
                  <div className="reel-progress-row">
                    {BASE_REELS.map((r, ri) => {
                      const w = ri < viewerIdx! ? 100 : ri === viewerIdx ? viewerProg * 100 : 0;
                      return (
                        <div key={r.id} className="reel-prog-track">
                          <div className="reel-prog-fill" style={{ width: `${w}%` }} />
                        </div>
                      );
                    })}
                  </div>

                  <div className="reel-main-bar">
                    <div className="reel-author">
                      <span className="reel-kb-badge">KB</span>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700 }}>KTM Bikeville</div>
                        <div style={{ fontSize: 11, opacity: 0.78 }}>{activeReel.place}</div>
                      </div>
                    </div>

                    <div className="reel-main-actions">
                      <button
                        type="button"
                        aria-label={viewerPaused ? "Play" : "Pause"}
                        onClick={() => setViewerPaused((p) => !p)}
                      >
                        {viewerPaused ? "▶" : "❚❚"}
                      </button>
                      <button
                        type="button"
                        aria-label={muted ? "Unmute" : "Mute"}
                        onClick={() => setMuted((m) => !m)}
                      >
                        {muted ? "🔇" : "🔊"}
                      </button>
                      <button type="button" aria-label="Close reel" onClick={closeViewer}>
                        ✕
                      </button>
                    </div>
                  </div>
                </div>

                <div className="reel-main-bottom" onPointerDown={(e) => e.stopPropagation()}>
                  <Headline text={activeReel.title} as="h3" className="reel-viewer-title" active />
                  <p className="reel-viewer-story">{activeReel.story}</p>

                  {matchedBike && (
                    <div className="reel-bike-match">
                      <div>
                        <div className="reel-match-kicker">{activeReel.matchLabel}</div>
                        <div className="reel-match-name">{matchedBike.name}</div>
                        <div className="reel-match-price">{matchedBike.priceLabel}</div>
                      </div>
                      <Button
                        label="See it"
                        variant="orange"
                        onClick={() => {
                          const bid = matchedBike.id;
                          closeViewer();
                          setTimeout(() => {
                            window.dispatchEvent(new CustomEvent("ktm:open-bike", { detail: { bikeId: bid } }));
                          }, 80);
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>

              {nextReel && (
                <button
                  type="button"
                  className="reel-side-preview"
                  onClick={() => {
                    setViewerIdx((viewerIdx! + 1) % BASE_REELS.length);
                    setViewerProg(0);
                  }}
                >
                  <img src={nextReel.img} alt={nextReel.title} />
                  <span className="reel-side-title">{nextReel.title}</span>
                </button>
              )}
            </div>

            <div className="reel-viewer-hint">
              Arrow keys to skip. Space to pause. Esc to close.
            </div>
          </>
        )}
      </dialog>
    </section>
  );
}
