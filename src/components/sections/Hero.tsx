"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "@/lib/scroll";
import { ScrollFramePlayer } from "@/lib/frame-player";
import Headline from "@/components/ui/Headline";
import Paragraph from "@/components/ui/Paragraph";
import Odometer from "@/components/ui/Odometer";
import "./Hero.css";

const FRAMES = 300;

const MESSAGES = [
  {
    range: [0, 0.14],
    align: "center",
    kicker: "KTM Bikeville",
    title: "Ready to Race",
    sub: "Scroll to begin the ride.",
  },
  {
    range: [0.18, 0.42],
    align: "left",
    kicker: "",
    title: "Engineered in Austria",
    sub: "Every KTM begins with obsessive engineering: race-proven parts, built to outlast the road.",
  },
  {
    range: [0.46, 0.70],
    align: "right",
    kicker: "",
    title: "Built for Every Terrain",
    sub: "From city streets to backcountry trails, there's a KTM designed for how you ride.",
  },
  {
    range: [0.74, 1.01],
    align: "left",
    kicker: "",
    title: "Join the Orange Army",
    sub: "Millions of riders worldwide trust KTM to deliver on the promise: Ready to Race.",
  },
] as const;

export default function Hero() {
  const heroRef = useRef<HTMLElement>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const [activeMsg, setActiveMsg] = useState(0);
  const [statsReady, setStatsReady] = useState(false);

  useEffect(() => {
    const wrap = canvasWrapRef.current;
    const heroEl = heroRef.current;
    if (!wrap || !heroEl) return;

    const assets: {
      bgPhoto: HTMLImageElement | null;
      dukeImg: HTMLImageElement | null;
      excImg: HTMLImageElement | null;
      rcImg: HTMLImageElement | null;
    } = { bgPhoto: null, dukeImg: null, excImg: null, rcImg: null };

    const renderFrame = (
      ctx: CanvasRenderingContext2D,
      width: number,
      height: number,
      index: number,
      total: number
    ) => {
      const p = index / Math.max(1, total - 1);
      const cx = width * 0.5;
      const cy = height * 0.5;

      // Deep showroom night/interior backdrop
      const sky = ctx.createLinearGradient(0, 0, 0, height * 0.65);
      sky.addColorStop(0, p < 0.35 ? "#0b1322" : "#16171a");
      sky.addColorStop(1, "#0b0b0c");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, width, height);

      // Background photo (cross-fades in as we walk deeper into the showroom)
      if (assets.bgPhoto) {
        ctx.save();
        const zoom = 1.0 + p * 0.34;
        const imgRatio = assets.bgPhoto.naturalWidth / assets.bgPhoto.naturalHeight;
        let dw = width * zoom;
        let dh = dw / imgRatio;
        if (dh < height * zoom) {
          dh = height * zoom;
          dw = dh * imgRatio;
        }
        ctx.globalAlpha = 0.34 + p * 0.24;
        ctx.drawImage(assets.bgPhoto, cx - dw / 2, cy - dh / 2, dw, dh);
        ctx.restore();
      }

      // Architectural showroom facade / interior ribs walking past camera
      const walkScale = 0.72 + p * 1.15;
      ctx.save();
      ctx.translate(cx, height * 0.48);
      ctx.scale(walkScale, walkScale);

      const fasciaW = width * 0.58;
      const fasciaH = height * 0.085;
      const fasciaY = -height * 0.28;
      ctx.fillStyle = "rgba(21, 21, 23, 0.92)";
      ctx.fillRect(-fasciaW / 2, fasciaY, fasciaW, fasciaH);

      // Glowing orange KTM sign bar
      const glow = ctx.createLinearGradient(0, fasciaY, 0, fasciaY + fasciaH + 44);
      glow.addColorStop(0, "rgba(255, 102, 0, 0.9)");
      glow.addColorStop(0.5, "rgba(217, 78, 0, 0.48)");
      glow.addColorStop(1, "rgba(255, 102, 0, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(-fasciaW * 0.48, fasciaY + fasciaH - 4, fasciaW * 0.96, 48);

      // Glass bay mullions
      ctx.strokeStyle = "rgba(247, 245, 242, 0.16)";
      ctx.lineWidth = 2;
      for (let i = -3; i <= 3; i++) {
        const x = (i / 3) * (fasciaW * 0.48);
        ctx.beginPath();
        ctx.moveTo(x, fasciaY + fasciaH);
        ctx.lineTo(x, height * 0.14);
        ctx.stroke();
      }
      ctx.restore();

      // Glossy wet-look showroom floor
      const floorY = height * 0.58;
      const floorGrad = ctx.createLinearGradient(0, floorY, 0, height);
      floorGrad.addColorStop(0, "#141518");
      floorGrad.addColorStop(0.45, "#0d0d0f");
      floorGrad.addColorStop(1, "#080809");
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, floorY, width, height - floorY);

      const floorGlow = ctx.createRadialGradient(
        cx,
        floorY + height * 0.14,
        10,
        cx,
        floorY + height * 0.14,
        width * 0.44
      );
      floorGlow.addColorStop(0, `rgba(255, 102, 0, ${0.22 + p * 0.16})`);
      floorGlow.addColorStop(1, "rgba(255, 102, 0, 0)");
      ctx.fillStyle = floorGlow;
      ctx.fillRect(0, floorY, width, height - floorY);

      const drawBike = (
        img: HTMLImageElement | null,
        bx: number,
        by: number,
        bw: number,
        alpha: number,
        flip = false
      ) => {
        if (!img || alpha <= 0.01) return;
        const bh = (bw * img.naturalHeight) / img.naturalWidth;
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(bx, by);
        if (flip) ctx.scale(-1, 1);
        ctx.drawImage(img, -bw / 2, -bh, bw, bh);
        ctx.restore();
      };

      const bikeZoom = 0.55 + p * 0.68;
      const bikeBaseY = floorY + height * 0.18 * (0.6 + p * 0.5);
      drawBike(assets.excImg, cx - width * (0.28 + p * 0.16), bikeBaseY, width * 0.28 * bikeZoom, 0.9);
      drawBike(assets.rcImg, cx + width * (0.28 + p * 0.16), bikeBaseY, width * 0.28 * bikeZoom, 0.9, true);
      drawBike(
        assets.dukeImg,
        cx + (p - 0.5) * width * 0.06,
        bikeBaseY + height * 0.04,
        width * 0.34 * bikeZoom,
        Math.min(1, 0.5 + p * 0.6)
      );
    };

    const player = new ScrollFramePlayer({
      container: wrap,
      totalFrames: FRAMES,
      render: renderFrame,
    });
    player.draw();

    const st = ScrollTrigger.create({
      trigger: heroEl,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        player.setPosition(self.progress);
        player.draw();
        const prog = self.progress;
        let idx = 0;
        for (let i = 0; i < MESSAGES.length; i++) {
          if (prog >= MESSAGES[i].range[0] && prog <= MESSAGES[i].range[1]) {
            idx = i;
            break;
          }
          if (prog > MESSAGES[i].range[1]) idx = i;
        }
        setActiveMsg(idx);
      },
    });

    let disposed = false;
    const loadImg = (src: string, key: keyof typeof assets) => {
      const img = new Image();
      img.onload = () => {
        if (disposed) return;
        assets[key] = img;
        player.renderNow();
      };
      img.src = src;
    };

    loadImg("/assets/bikes/rc-390.jpg", "bgPhoto");
    loadImg("/assets/bikes/1390-sdr-official.png", "dukeImg");
    loadImg("/assets/bikes/350-excf-official.png", "excImg");
    loadImg("/assets/bikes/rc390-official.png", "rcImg");

    const t = setTimeout(() => setStatsReady(true), 400);
    return () => {
      disposed = true;
      clearTimeout(t);
      st.kill();
      player.dispose();
    };
  }, []);

  return (
    <section ref={heroRef} id="hero" className="hero-section">
      <div className="hero-pin">
        <div ref={canvasWrapRef} className="hero-canvas-wrap" aria-hidden="true" />
        <div className="hero-vignette" aria-hidden="true" />

        <div className="hero-overlay">
          {MESSAGES.map((m, i) => {
            const isActive = activeMsg === i;
            return (
              <div
                key={i}
                className={`hero-msg hero-msg--${m.align} ${isActive ? "is-active" : ""}`}
                aria-hidden={!isActive}
              >
                {m.kicker && <span className="hero-kicker">{m.kicker}</span>}
                <Headline
                  text={m.title}
                  as={i === 0 ? "h1" : "h2"}
                  className="hero-title"
                  active={isActive}
                />
                <Paragraph text={m.sub} className="hero-sub" active={isActive} />
              </div>
            );
          })}

          <div className="hero-bottom">
            <div
              className={`hero-scroll-cue ${activeMsg > 0 ? "is-gone" : ""}`}
              aria-hidden="true"
            >
              <span className="blink">↓</span>
            </div>

            <div className="hero-stats">
              <div className="hero-stat">
                <span className="hero-stat-icon" aria-hidden="true">🏆</span>
                <div>
                  <div className="hero-stat-val">
                    <Odometer value={statsReady ? "25+" : "00+"} />
                  </div>
                  <div className="hero-stat-lbl">Years racing</div>
                </div>
              </div>
              <div className="hero-stat">
                <span className="hero-stat-icon" aria-hidden="true">⚡</span>
                <div>
                  <div className="hero-stat-val">
                    <Odometer value={statsReady ? "500+" : "000+"} />
                  </div>
                  <div className="hero-stat-lbl">Bikes delivered</div>
                </div>
              </div>
              <div className="hero-stat">
                <span className="hero-stat-icon" aria-hidden="true">📍</span>
                <div>
                  <div className="hero-stat-val">
                    <Odometer value={statsReady ? "50+" : "00+"} />
                  </div>
                  <div className="hero-stat-lbl">Cities served</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
