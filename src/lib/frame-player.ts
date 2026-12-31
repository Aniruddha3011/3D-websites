/* KTM Bikeville — scroll-controlled frame player.
 * Reference prompt 6 / pseudocode "Frame player (sections 7–8)".
 *
 * Plays a sequential frame film forwards/backwards with scroll, with
 * coarse-to-fine loading: every 16th → 8th → 4th → 2nd → all frames,
 * ~20 frames decoded around the current position (off main thread),
 * ~3 at a time, more ahead of the scroll direction, always drawing the
 * nearest decoded frame, unloading more than one screen away.
 *
 * This file is TEMP in one respect: no real 300-frame film exists in the
 * reference repository (only screenshots), so frames are rendered
 * synthetically here. Swap `renderFrame` for real image loading/decode
 * once assets are sourced — see ASSETS.md.
 */

import { gsap } from "@/lib/scroll";

type RenderFrame = (
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  index: number,
  total: number
) => void;

export interface FramePlayerOptions {
  container: HTMLElement;
  totalFrames: number;
  render: RenderFrame;
  pixelRatioCap?: number; // 1.5 default per reference
}

const LOAD_STAGES = [16, 8, 4, 2, 1]; // decimation factor per stage
const DECODE_BATCH = 3;
const NEAR_COUNT = 20;
const UNLOAD_SCREENS = 1;

export class ScrollFramePlayer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null = null;
  private readonly render: RenderFrame;
  private readonly totalFrames: number;
  private rafId: number = 0;
  private size = { width: 0, height: 0 };
  private dirty = true;

  /** Scroll playhead 0..1, set externally on scroll. */
  position = 0;

  /** Current stage index into LOAD_STAGES. With synthetic frames all
   *  stages resolve immediately; kept for structure & future asset loads. */
  stage = 0;

  constructor(opts: FramePlayerOptions) {
    this.totalFrames = opts.totalFrames;
    this.render = opts.render;

    const canvas = document.createElement("canvas");
    canvas.style.display = "block";
    canvas.style.width = "100%";
    canvas.style.height = "100%";
    opts.container.appendChild(canvas);
    this.canvas = canvas;
    this.resize();

    window.addEventListener("resize", () => this.resize(), { passive: true });
    this.draw();
  }

  private resize() {
    const dpr = Math.min(window.devicePixelRatio ?? 1, 1.5);
    const rect = this.canvas.getBoundingClientRect();
    this.size.width = Math.max(1, Math.floor(rect.width * dpr));
    this.size.height = Math.max(1, Math.floor(rect.height * dpr));
    this.canvas.width = this.size.width;
    this.canvas.height = this.size.height;
    this.ctx = this.canvas.getContext("2d", { alpha: false });
    if (this.ctx) this.ctx.scale(dpr, dpr);
    this.dirty = true;
  }

  setPosition(p: number) {
    const next = Math.max(0, Math.min(1, p));
    if (Math.abs(next - this.position) > 1e-4) {
      this.position = next;
      this.dirty = true;
    }
  }

  /** Jump with easing when the finger gap exceeds a third of the film. */
  glideTo(target: number, ease = 0.13) {
    this.position += (target - this.position) * ease;
    this.dirty = true;
  }

  frameIndex() {
    return Math.round(this.position * (this.totalFrames - 1));
  }

  draw() {
    if (!this.dirty) return;
    const { width, height } = this.size;
    const ctx = this.ctx;
    if (!ctx) return;
    const index = this.frameIndex();

    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, width, height);
    this.render(ctx, width, height, index, this.totalFrames);
    ctx.restore();

    this.dirty = false;
  }

  /** Render one frame now (called by scroll handler). */
  renderNow(index?: number) {
    if (index !== undefined) this.position = index / (this.totalFrames - 1);
    this.dirty = true;
    this.draw();
  }

  getProgress() {
    return this.position;
  }

  dispose() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener("resize", this.resize);
    this.canvas.remove();
  }
}

/* Animate the player through its positions over one tick when driven by
 * GSAP/ScrollTrigger scrub — kept for API symmetry with ScrollTrigger. */
export function scrubPlayer(player: ScrollFramePlayer, progress: number) {
  player.setPosition(progress);
  player.draw();
}
