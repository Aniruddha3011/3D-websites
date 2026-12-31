"use client";

import { useEffect, useRef, useState } from "react";
import { ScrollTrigger } from "@/lib/scroll";
import { ScrollFramePlayer } from "@/lib/frame-player";
import Headline from "@/components/ui/Headline";
import Paragraph from "@/components/ui/Paragraph";
import "./Engineering.css";

const FRAMES = 300;

const CAPTIONS = [
  {
    at: 0,
    title: "Built for the Dirt",
    sub: "Every KTM is tested where it matters most, off the tarmac.",
  },
  {
    at: 0.34,
    title: "Engineered to Push Limits",
    sub: "Precision suspension and race-bred power, ready for any terrain.",
  },
  {
    at: 0.67,
    title: "Ready When You Are",
    sub: "From the showroom to the trail, in one ride.",
  },
];

const CALLOUTS = [
  { label: "TRELLIS FRAME", ax: -0.24, ay: -0.18, tx: -0.34, ty: -0.28 },
  { label: "DOHC ENGINE", ax: -0.04, ay: 0.04, tx: -0.32, ty: -0.05 },
  { label: "WP FORKS", ax: 0.16, ay: -0.12, tx: 0.18, ty: -0.30 },
  { label: "FUEL TANK", ax: 0.04, ay: -0.16, tx: 0.32, ty: -0.26 },
  { label: "SWINGARM", ax: 0.22, ay: 0.10, tx: 0.34, ty: 0.02 },
  { label: "EXHAUST", ax: 0.02, ay: 0.16, tx: -0.10, ty: 0.31 },
  { label: "WHEELS", ax: -0.26, ay: 0.14, tx: -0.38, ty: 0.14 },
];

export default function Engineering() {
  const secRef = useRef<HTMLElement>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);
  const [captionIdx, setCaptionIdx] = useState(0);

  useEffect(() => {
    const wrap = canvasWrapRef.current;
    const sec = secRef.current;
    if (!wrap || !sec) return;

    let loadedImg: HTMLImageElement | null = null;
    let disposed = false;

    const renderFrame = (
      ctx: CanvasRenderingContext2D,
      width: number,
      height: number,
      index: number,
      total: number
    ) => {
      const p = index / Math.max(1, total - 1);
      const explode = Math.sin(p * Math.PI);
      const cx = width * 0.5;
      const cy = height * 0.52;

      const bg = ctx.createRadialGradient(cx, cy, 40, cx, cy, Math.max(width, height) * 0.7);
      bg.addColorStop(0, "#1c1f24");
      bg.addColorStop(1, "#0b0b0c");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = "rgba(255, 102, 0, 0.18)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, height * 0.78);
      ctx.lineTo(width, height * 0.78);
      ctx.stroke();

      const isNarrow = width < height * 1.1;
      const panX = isNarrow ? Math.sin(p * Math.PI * 2) * width * 0.28 : 0;

      const baseW = Math.min(width * (isNarrow ? 1.35 : 0.62), height * 1.05);
      const baseH = loadedImg
        ? (baseW * loadedImg.naturalHeight) / loadedImg.naturalWidth
        : baseW * 0.66;
      const bx = cx + panX;
      const by = cy;

      if (loadedImg) {
        if (explode > 0.05) {
          ctx.save();
          ctx.globalAlpha = 0.22 * explode;
          ctx.translate(bx - explode * 28, by - explode * 18);
          ctx.drawImage(loadedImg, -baseW / 2, -baseH / 2, baseW, baseH);
          ctx.restore();
        }

        ctx.save();
        ctx.translate(bx, by);
        ctx.drawImage(loadedImg, -baseW / 2, -baseH / 2, baseW, baseH);
        ctx.restore();
      }

      const calloutAlpha = Math.max(0, Math.min(1, (explode - 0.18) * 2.2));
      if (calloutAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = calloutAlpha;
        CALLOUTS.forEach((c) => {
          const x1 = bx + c.ax * baseW;
          const y1 = by + c.ay * baseH;
          const x2 = bx + c.tx * baseW;
          const y2 = by + c.ty * baseH;

          ctx.strokeStyle = "#ff6600";
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(x1, y1);
          ctx.lineTo(x2, y2);
          ctx.stroke();

          ctx.fillStyle = "#ff6600";
          ctx.beginPath();
          ctx.arc(x1, y1, 4, 0, Math.PI * 2);
          ctx.fill();

          ctx.font = '800 13px "Saira", system-ui, sans-serif';
          const tw = ctx.measureText(c.label).width + 20;
          const lx = x2 < bx ? x2 - tw : x2;
          const ly = y2 - 14;
          ctx.fillStyle = "rgba(11, 11, 12, 0.82)";
          ctx.fillRect(lx, ly, tw, 26);
          ctx.strokeStyle = "rgba(247, 245, 242, 0.35)";
          ctx.strokeRect(lx, ly, tw, 26);
          ctx.fillStyle = "#f7f5f2";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(c.label, lx + tw / 2, ly + 13);
        });
        ctx.restore();
      }
    };

    const player = new ScrollFramePlayer({
      container: wrap,
      totalFrames: FRAMES,
      render: renderFrame,
    });
    player.draw();

    const st = ScrollTrigger.create({
      trigger: sec,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        player.setPosition(self.progress);
        player.draw();
        const pr = self.progress;
        setCaptionIdx(pr >= 0.67 ? 2 : pr >= 0.34 ? 1 : 0);
      },
    });

    const img = new Image();
    img.onload = () => {
      if (disposed) return;
      loadedImg = img;
      player.renderNow();
    };
    img.src = "/assets/bikes/1390-sdr-official.png";

    return () => {
      disposed = true;
      st.kill();
      player.dispose();
    };
  }, []);

  return (
    <section ref={secRef} id="engineering" className="eng-section">
      <div className="eng-pin">
        <div ref={canvasWrapRef} className="eng-canvas-wrap" aria-hidden="true" />

        {CAPTIONS.map((cap, idx) => {
          const isActive = captionIdx === idx;
          return (
            <div
              key={idx}
              className={`eng-caption ${isActive ? "is-active" : ""}`}
              aria-hidden={!isActive}
            >
              <Headline text={cap.title} as="h2" className="eng-title" active={isActive} />
              <Paragraph text={cap.sub} className="eng-sub" active={isActive} />
            </div>
          );
        })}
      </div>
    </section>
  );
}
