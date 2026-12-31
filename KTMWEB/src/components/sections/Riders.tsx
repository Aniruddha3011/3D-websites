"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { BIKES } from "@/lib/bikes";
import { ScrollTrigger, scrollTo } from "@/lib/scroll";
import { prefersReducedMotion } from "@/lib/sleep";
import Odometer from "@/components/ui/Odometer";
import Paragraph from "@/components/ui/Paragraph";
import "./Riders.css";

const ROOMS = [
  { id: "dirt", label: "Dirt", sub: "Enduro and motocross", s: 4 },
  { id: "track", label: "Track", sub: "Race-bred, flat out", s: 24 },
  { id: "street", label: "Street", sub: "Stunts, corners, commutes", s: 44 },
  { id: "trust", label: "Trust", sub: "What you get from us", s: 64 },
] as const;

const GALLERY_PHOTOS = [
  { s: 7, side: -1, src: "/assets/riders/rider-1.jpg", caption: "Superman: hands off, feet off, nothing but sky" },
  { s: 15, side: 1, src: "/assets/riders/rider-2.jpg", caption: "Flat out: through the smoke, still on the gas" },
  { s: 22, side: -1, src: "/assets/riders/rider-5.jpg", caption: "Pine run: loose dirt and no line to follow" },
  { s: 32, side: -1, src: "/assets/riders/rider-3.jpg", caption: "Full tuck: the view most riders get" },
  { s: 47, side: 1, src: "/assets/riders/rider-4.jpg", caption: "Wheelie: power the moment you ask for it" },
  { s: 56, side: -1, src: "/assets/riders/rider-6.jpg", caption: "Stoppie: all the weight on one wheel" },
];

const PLINTH_BIKES = [
  { bikeId: "ktm-1290-super-adventure-s", s: 2, side: -2.4 },
  { bikeId: "ktm-350-exc-f", s: 14, side: 2.4 },
  { bikeId: "ktm-1390-super-duke-r", s: 30, side: 2.4 },
  { bikeId: "ktm-rc-390", s: 42, side: -2.4 },
  { bikeId: "ktm-390-enduro-r", s: 54, side: 2.4 },
];

const PROMISES = [
  "Only genuine KTM parts",
  "Certified technicians",
  "Delivery across India",
  "Easy EMI options",
];

const OFFERS = [
  "Free delivery on orders over ₹50,000",
  "Easy EMI from ₹4,999 a month",
  "100% genuine KTM parts",
  "New: 1390 Super Duke R now available",
  "Free 3 services on every new bike",
];

function headingAt(s: number): number {
  if (s >= 60) return headingAt(59.99);
  return 0.85 * Math.sin((2 * Math.PI * s) / 48);
}

function makeTextPlane(
  text: string,
  opts: { w?: number; h?: number; bg?: string; fg?: string; accent?: string; fontSize?: number; sub?: string } = {}
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = opts.w ?? 1024;
  canvas.height = opts.h ?? 512;
  const ctx = canvas.getContext("2d")!;
  if (opts.bg && opts.bg !== "transparent") {
    ctx.fillStyle = opts.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.fillStyle = opts.fg ?? "#0b0b0c";
  ctx.font = `900 ${opts.fontSize ?? 140}px "Saira", system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 - (opts.sub ? 26 : 0));
  if (opts.sub) {
    ctx.fillStyle = opts.accent ?? "#ff6600";
    ctx.font = `700 36px system-ui, sans-serif`;
    ctx.fillText(opts.sub, canvas.width / 2, canvas.height / 2 + 86);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makePosterTexture(title: string, sub: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#151517";
  ctx.fillRect(0, 0, 512, 768);

  // Two leaning orange stripes
  ctx.save();
  ctx.translate(256, 280);
  ctx.rotate(-0.18);
  ctx.fillStyle = "#ff6600";
  ctx.fillRect(-320, -140, 640, 140);
  ctx.fillRect(-320, 20, 640, 26);
  ctx.restore();

  ctx.fillStyle = "#f7f5f2";
  ctx.font = '900 120px "Saira", system-ui, sans-serif';
  ctx.textAlign = "center";
  ctx.fillText(title.toUpperCase(), 256, 560);

  ctx.fillStyle = "#e8e4dd";
  ctx.font = "600 24px system-ui, sans-serif";
  ctx.fillText(sub, 256, 620);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function Riders() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const offersTrackRef = useRef<HTMLDivElement>(null);

  const [activeRoom, setActiveRoom] = useState(0);
  const [showTrust, setShowTrust] = useState(false);

  const targetSRef = useRef(-6);
  const lastRoomRef = useRef(0);
  const lastTrustRef = useRef(false);
  const plinthBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Precompute centerline table from s = -8 to 72 (every 0.1m)
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    const S_MIN = -8;
    const S_MAX = 72;
    const STEP = 0.1;
    const N = Math.round((S_MAX - S_MIN) / STEP) + 1;

    const pts: { s: number; x: number; z: number; h: number }[] = [];
    let cx = 0;
    let cz = 0;
    for (let i = 0; i < N; i++) {
      const s = S_MIN + i * STEP;
      const h = headingAt(s);
      pts.push({ s, x: cx, z: cz, h });
      cx += Math.sin(h) * STEP;
      cz -= Math.cos(h) * STEP;
    }

    const atPath = (s: number, side: number) => {
      const idx = Math.max(0, Math.min(N - 1, Math.round((s - S_MIN) / STEP)));
      const p = pts[idx];
      const rx = Math.cos(p.h);
      const rz = Math.sin(p.h);
      return {
        pos: new THREE.Vector3(p.x + rx * side, 0, p.z + rz * side),
        heading: p.h,
        right: new THREE.Vector3(rx, 0, rz),
      };
    };

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#f7f5f2");
    scene.fog = new THREE.Fog("#f7f5f2", 26, 62);

    const camera = new THREE.PerspectiveCamera(54, 16 / 9, 0.1, 100);

    // Build curved floor, road, walls, ceiling, and orange light ledges
    const roadVerts: number[] = [];
    const roadUvs: number[] = [];
    const floorVerts: number[] = [];
    const leftWallVerts: number[] = [];
    const rightWallVerts: number[] = [];
    const ledgeVerts: number[] = [];
    const ceilVerts: number[] = [];
    const indices: number[] = [];

    for (let i = 0; i < N; i++) {
      const p = pts[i];
      const rx = Math.cos(p.h);
      const rz = Math.sin(p.h);
      const u = i / (N - 1);

      // Floor (-4m to +4m)
      floorVerts.push(p.x - rx * 4, 0, p.z - rz * 4, p.x + rx * 4, 0, p.z + rz * 4);
      // Road (-1.75m to +1.75m)
      roadVerts.push(p.x - rx * 1.75, 0.01, p.z - rz * 1.75, p.x + rx * 1.75, 0.01, p.z + rz * 1.75);
      roadUvs.push(0, u * 24, 1, u * 24);
      // Left wall
      leftWallVerts.push(p.x - rx * 4, 0, p.z - rz * 4, p.x - rx * 4, 3.75, p.z - rz * 4);
      // Right wall
      rightWallVerts.push(p.x + rx * 4, 0, p.z + rz * 4, p.x + rx * 4, 3.75, p.z + rz * 4);
      // Ceiling
      ceilVerts.push(p.x - rx * 4, 3.75, p.z - rz * 4, p.x + rx * 4, 3.75, p.z + rz * 4);
      // Center ceiling light strip
      ledgeVerts.push(p.x - rx * 0.14, 3.73, p.z - rz * 0.14, p.x + rx * 0.14, 3.73, p.z + rz * 0.14);

      if (i < N - 1) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        indices.push(a, b, c, b, d, c);
      }
    }

    const makeRibbon = (verts: number[], mat: THREE.Material, uvs?: number[]) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
      if (uvs) g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
      g.setIndex(indices);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat);
      scene.add(m);
      return m;
    };

    // Road texture with dashed center line
    const roadCanvas = document.createElement("canvas");
    roadCanvas.width = 256;
    roadCanvas.height = 512;
    const rctx = roadCanvas.getContext("2d")!;
    rctx.fillStyle = "#222326";
    rctx.fillRect(0, 0, 256, 512);
    rctx.fillStyle = "#f7f5f2";
    rctx.fillRect(10, 0, 8, 512);
    rctx.fillRect(238, 0, 8, 512);
    rctx.fillRect(124, 40, 8, 200);
    rctx.fillRect(124, 300, 8, 200);
    const roadTex = new THREE.CanvasTexture(roadCanvas);
    roadTex.wrapS = THREE.RepeatWrapping;
    roadTex.wrapT = THREE.RepeatWrapping;

    // Wall mural texture spanning Dirt -> Track -> Street -> Trust
    const muralCanvas = document.createElement("canvas");
    muralCanvas.width = 4096;
    muralCanvas.height = 512;
    const mctx = muralCanvas.getContext("2d")!;
    mctx.fillStyle = "#f7f5f2";
    mctx.fillRect(0, 0, 4096, 512);

    // Dirt room (0..1100): orange layered mountains & contour lines
    mctx.fillStyle = "#ffd9bf";
    mctx.beginPath();
    mctx.moveTo(0, 512);
    for (let x = 0; x <= 1150; x += 60) {
      mctx.lineTo(x, 280 + Math.sin(x * 0.009) * 65);
    }
    mctx.lineTo(1150, 512);
    mctx.fill();
    mctx.fillStyle = "#ff9955";
    mctx.beginPath();
    mctx.moveTo(0, 512);
    for (let x = 0; x <= 1150; x += 60) {
      mctx.lineTo(x, 360 + Math.cos(x * 0.011) * 55);
    }
    mctx.lineTo(1150, 512);
    mctx.fill();

    // Track room (1150..2350): sweeping orange & ink racing stripes
    mctx.fillStyle = "#ff6600";
    mctx.beginPath();
    mctx.moveTo(1150, 290);
    mctx.bezierCurveTo(1550, 140, 1950, 380, 2350, 210);
    mctx.lineTo(2350, 320);
    mctx.bezierCurveTo(1950, 470, 1550, 240, 1150, 390);
    mctx.closePath();
    mctx.fill();
    mctx.fillStyle = "#151517";
    mctx.beginPath();
    mctx.moveTo(1150, 405);
    mctx.bezierCurveTo(1550, 260, 1950, 490, 2350, 335);
    mctx.lineTo(2350, 380);
    mctx.bezierCurveTo(1950, 510, 1550, 300, 1150, 445);
    mctx.closePath();
    mctx.fill();

    // Street room (2350..3450): sunset city skyline
    mctx.fillStyle = "#ffe5d1";
    mctx.fillRect(2350, 0, 1100, 512);
    mctx.fillStyle = "#d94e00";
    for (let x = 2370; x < 3420; x += 54) {
      const bh = 90 + ((x * 37) % 160);
      mctx.fillRect(x, 512 - bh, 42, bh);
    }

    // Trust room (3450..4096): solid KTM orange
    mctx.fillStyle = "#ff6600";
    mctx.fillRect(3450, 0, 646, 512);

    const muralTex = new THREE.CanvasTexture(muralCanvas);
    muralTex.colorSpace = THREE.SRGBColorSpace;
    const wallUvs: number[] = [];
    for (let i = 0; i < N; i++) {
      const u = i / (N - 1);
      wallUvs.push(u, 0, u, 1);
    }

    makeRibbon(floorVerts, new THREE.MeshBasicMaterial({ color: "#e8e4dd", side: THREE.DoubleSide }));
    makeRibbon(roadVerts, new THREE.MeshBasicMaterial({ map: roadTex, side: THREE.DoubleSide }), roadUvs);
    makeRibbon(leftWallVerts, new THREE.MeshBasicMaterial({ map: muralTex, side: THREE.DoubleSide }), wallUvs);
    makeRibbon(rightWallVerts, new THREE.MeshBasicMaterial({ map: muralTex, side: THREE.DoubleSide }), wallUvs);
    makeRibbon(ceilVerts, new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide }));
    makeRibbon(ledgeVerts, new THREE.MeshBasicMaterial({ color: "#ffffff", side: THREE.DoubleSide }));

    // Orange floor-wall trim line
    const leftTrimPts: THREE.Vector3[] = [];
    const rightTrimPts: THREE.Vector3[] = [];
    for (let i = 0; i < N; i += 2) {
      const p = pts[i];
      const rx = Math.cos(p.h);
      const rz = Math.sin(p.h);
      leftTrimPts.push(new THREE.Vector3(p.x - rx * 3.96, 0.04, p.z - rz * 3.96));
      rightTrimPts.push(new THREE.Vector3(p.x + rx * 3.96, 0.04, p.z + rz * 3.96));
    }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(leftTrimPts), new THREE.LineBasicMaterial({ color: "#ff6600" })));
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(rightTrimPts), new THREE.LineBasicMaterial({ color: "#ff6600" })));

    // "RIDDEN BY PASSION" curved lettering on right wall at s = 4..13
    const letters = "RIDDEN BY PASSION";
    letters.split("").forEach((ch, idx) => {
      if (ch === " ") return;
      const ls = 1.5 + idx * 0.65;
      const { pos, heading } = atPath(ls, 3.9);
      const tex = makeTextPlane(ch, { w: 256, h: 256, bg: "transparent", fg: "#151517", fontSize: 190 });
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(0.75, 0.95),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true })
      );
      m.position.set(pos.x, 1.8, pos.z);
      m.rotation.y = -heading - Math.PI / 2;
      scene.add(m);
    });

    // End wall in Trust room (s = 71.5) with "POWERED BY TRUST"
    const endWallInfo = atPath(71.5, 0);
    const endWallTex = makeTextPlane("POWERED BY TRUST", {
      w: 1280,
      h: 640,
      bg: "#ff6600",
      fg: "#f7f5f2",
      fontSize: 112,
      sub: "BIKEVILLE PUNE",
      accent: "#0b0b0c",
    });
    const endWall = new THREE.Mesh(
      new THREE.PlaneGeometry(8.2, 3.8),
      new THREE.MeshBasicMaterial({ map: endWallTex })
    );
    endWall.position.set(endWallInfo.pos.x, 1.9, endWallInfo.pos.z);
    endWall.rotation.y = -endWallInfo.heading;
    scene.add(endWall);

    // Room posters
    const texLoader = new THREE.TextureLoader();
    ROOMS.slice(0, 3).forEach((room) => {
      const { pos, heading } = atPath(room.s, -3.88);
      const poster = new THREE.Mesh(
        new THREE.PlaneGeometry(1.7, 2.55),
        new THREE.MeshBasicMaterial({ map: makePosterTexture(room.label, room.sub) })
      );
      poster.position.set(pos.x, 1.75, pos.z);
      poster.rotation.y = -heading + Math.PI / 2;
      scene.add(poster);
    });

    // Framed rider photos
    GALLERY_PHOTOS.forEach((gp) => {
      const { pos, heading } = atPath(gp.s, gp.side * 3.88);
      const tex = texLoader.load(gp.src);
      tex.colorSpace = THREE.SRGBColorSpace;
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(2.3, 1.6, 0.08),
        new THREE.MeshBasicMaterial({ color: "#0b0b0c" })
      );
      const pic = new THREE.Mesh(
        new THREE.PlaneGeometry(2.14, 1.44),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      pic.position.z = 0.045;
      frame.add(pic);

      const capTex = makeTextPlane(gp.caption, { w: 1024, h: 128, bg: "#0b0b0c", fg: "#f7f5f2", fontSize: 34 });
      const cap = new THREE.Mesh(
        new THREE.PlaneGeometry(1.9, 0.24),
        new THREE.MeshBasicMaterial({ map: capTex })
      );
      cap.position.set(-0.1, -0.9, 0.05);
      cap.rotation.z = -0.04;
      frame.add(cap);

      frame.position.set(pos.x, 1.82, pos.z);
      frame.rotation.y = -heading + (gp.side < 0 ? Math.PI / 2 : -Math.PI / 2);
      scene.add(frame);
    });

    // 4 Trust promises on walls
    PROMISES.forEach((pr, idx) => {
      const side = idx % 2 === 0 ? -1 : 1;
      const { pos, heading } = atPath(61 + idx * 2.2, side * 3.88);
      const tex = makeTextPlane(pr.toUpperCase(), { w: 1024, h: 256, bg: "#151517", fg: "#f7f5f2", fontSize: 54 });
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(2.8, 0.7),
        new THREE.MeshBasicMaterial({ map: tex })
      );
      m.position.set(pos.x, 1.8, pos.z);
      m.rotation.y = -heading + (side < 0 ? Math.PI / 2 : -Math.PI / 2);
      scene.add(m);
    });

    // 5 Bikes on round white plinths with orange ring
    interface PlinthObj {
      bikeId: string;
      name: string;
      group: THREE.Group;
      bikePlane: THREE.Mesh;
      worldPos: THREE.Vector3;
    }

    const plinths: PlinthObj[] = PLINTH_BIKES.map((pb) => {
      const bike = BIKES.find((b) => b.id === pb.bikeId)!;
      const { pos } = atPath(pb.s, pb.side);
      const group = new THREE.Group();
      group.position.set(pos.x, 0, pos.z);

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(1.15, 1.2, 0.16, 36),
        new THREE.MeshBasicMaterial({ color: "#ffffff" })
      );
      base.position.y = 0.08;
      group.add(base);

      const ring = new THREE.Mesh(
        new THREE.RingGeometry(1.16, 1.24, 36),
        new THREE.MeshBasicMaterial({ color: "#ff6600", side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.02;
      group.add(ring);

      const tex = texLoader.load(bike.photo);
      tex.colorSpace = THREE.SRGBColorSpace;
      const aspect = bike.photoWidth / bike.photoHeight;
      const h = 1.45;
      const bikeMat = new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: tex },
          uFlipX: { value: bike.flipX ? 1.0 : 0.0 },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform sampler2D uMap;
          uniform float uFlipX;
          varying vec2 vUv;
          void main() {
            vec2 uv = vUv;
            if (uFlipX > 0.5) uv.x = 1.0 - uv.x;
            vec4 c = texture2D(uMap, uv);
            float lum = dot(c.rgb, vec3(0.299, 0.587, 0.114));
            float maxC = max(c.r, max(c.g, c.b));
            float minC = min(c.r, min(c.g, c.b));
            float sat = maxC > 0.001 ? (maxC - minC) / maxC : 0.0;
            float bg = smoothstep(0.86, 0.96, lum) * (1.0 - smoothstep(0.04, 0.14, sat));
            float a = c.a * (1.0 - bg);
            if (a < 0.08) discard;
            gl_FragColor = vec4(c.rgb, a);
          }
        `,
        transparent: true,
      });
      const bikePlane = new THREE.Mesh(
        new THREE.PlaneGeometry(h * aspect, h),
        bikeMat
      );
      bikePlane.position.y = 0.16 + h * 0.45;
      group.add(bikePlane);

      scene.add(group);
      return {
        bikeId: bike.id,
        name: bike.name,
        group,
        bikePlane,
        worldPos: new THREE.Vector3(pos.x, 0.25, pos.z),
      };
    });

    const onResize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      renderer.setSize(rect.width, rect.height, false);
      const aspect = rect.width / rect.height;
      camera.fov = aspect < 1 ? 66 : 54;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();
    };
    onResize();
    window.addEventListener("resize", onResize);

    const st = ScrollTrigger.create({
      trigger: section,
      start: "top bottom",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (self) => {
        const walkP = Math.min(1, self.progress / 0.9);
        targetSRef.current = -6 + walkP * (66 - -6);
      },
    });

    let walkedS = -6;
    let velS = 0;
    let raf = 0;
    let lastTime = performance.now();
    const proj = new THREE.Vector3();
    let renderedOnce = false;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (renderedOnce && section.classList.contains("asleep")) return;
      renderedOnce = true;

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // Critically damped spring along corridor
      const target = targetSRef.current;
      const diff = target - walkedS;
      if (prefersReducedMotion()) {
        walkedS = target;
      } else {
        const stiffness = 7.5;
        const damping = 2 * Math.sqrt(stiffness);
        const accel = stiffness * diff - damping * velS;
        velS = Math.max(-15, Math.min(15, velS + accel * dt));
        walkedS += velS * dt;
      }

      const camHere = atPath(walkedS, 0);
      const camAhead = atPath(Math.min(71.5, walkedS + 4.5), 0);
      camera.position.set(camHere.pos.x, 1.62, camHere.pos.z);
      camera.lookAt(camAhead.pos.x, 1.52, camAhead.pos.z);

      // Update active room only when changed
      let rm = 0;
      for (let i = 0; i < ROOMS.length; i++) {
        if (walkedS >= ROOMS[i].s - 2.5) rm = i;
      }
      if (rm !== lastRoomRef.current) {
        lastRoomRef.current = rm;
        setActiveRoom(rm);
      }
      const nextTrust = walkedS > 62.5;
      if (nextTrust !== lastTrustRef.current) {
        lastTrustRef.current = nextTrust;
        setShowTrust(nextTrust);
      }

      // Turn plinth bikes to face camera & project buttons directly on DOM
      const rect = canvas.getBoundingClientRect();
      plinths.forEach((p) => {
        p.bikePlane.lookAt(camera.position.x, p.bikePlane.position.y, camera.position.z);
        const btn = plinthBtnRefs.current[p.bikeId];
        if (!btn) return;
        const dist = camera.position.distanceTo(p.worldPos);
        if (dist < 14 && dist > 1.8 && rect.width > 0) {
          proj.copy(p.worldPos).project(camera);
          if (proj.z < 1) {
            const x = (proj.x * 0.5 + 0.5) * rect.width;
            const y = (-proj.y * 0.5 + 0.5) * rect.height;
            if (x > 64 && x < rect.width - 64) {
              btn.style.display = "inline-flex";
              btn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
              return;
            }
          }
        }
        btn.style.display = "none";
      });

      renderer.render(scene, camera);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      st.kill();
      window.removeEventListener("resize", onResize);
      renderer.dispose();
    };
  }, []);

  // Offers band continuous scroll-reactive marquee
  useEffect(() => {
    const track = offersTrackRef.current;
    const section = sectionRef.current;
    if (!track || !section || prefersReducedMotion()) return;

    let x = 0;
    let speed = 70;
    let lastY = window.scrollY;
    let lastTime = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (section.classList.contains("asleep")) return;

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const y = window.scrollY;
      const vy = (y - lastY) / Math.max(0.008, dt);
      lastY = y;

      const dir = Math.abs(vy) > 40 ? Math.sign(vy) : 1;
      const targetSpeed = dir * (70 + Math.min(Math.abs(vy) * 0.45, 700));
      speed += (targetSpeed - speed) * 0.08;

      const halfWidth = track.scrollWidth / 2;
      if (halfWidth > 0) {
        x = (x - speed * dt) % halfWidth;
        if (x > 0) x -= halfWidth;
        track.style.transform = `translate3d(${x.toFixed(1)}px, 0, 0)`;
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const jumpToRoom = (roomIdx: number) => {
    const sec = sectionRef.current;
    if (!sec) return;
    const sTarget = ROOMS[roomIdx].s;
    const walkP = (sTarget - -6) / (66 - -6);
    const totalScrollable = sec.offsetHeight - window.innerHeight;
    const y = sec.offsetTop + walkP * 0.9 * totalScrollable;
    scrollTo(y, { duration: 1.6 + roomIdx * 0.4 });
  };

  const openBike = (bikeId: string) => {
    window.dispatchEvent(new CustomEvent("ktm:open-bike", { detail: { bikeId } }));
  };

  return (
    <section ref={sectionRef} id="riders" className="riders-section">
      <div className="riders-pin">
        <canvas ref={canvasRef} className="riders-canvas" />

        {PLINTH_BIKES.map((pb) => {
          const bike = BIKES.find((b) => b.id === pb.bikeId);
          if (!bike) return null;
          return (
            <button
              key={pb.bikeId}
              ref={(el) => {
                plinthBtnRefs.current[pb.bikeId] = el;
              }}
              type="button"
              className="riders-plinth-btn"
              style={{ left: 0, top: 0, display: "none" }}
              onClick={() => openBike(pb.bikeId)}
            >
              <span>{bike.name}</span>
              <span className="riders-plinth-tag">Configure →</span>
            </button>
          );
        })}

        <div className={`riders-trust-card ${showTrust ? "is-visible" : ""}`}>
          <Paragraph
            text="From your first test ride to years of after-sales service, Bikeville stands behind every KTM we sell, with a dealership network you can rely on."
            active={showTrust}
          />
          <div className="riders-trust-rating">
            <Odometer value="4.8★" />
            <span className="riders-trust-rating-lbl">Customer rating</span>
          </div>
        </div>

        <nav className="riders-rooms-nav" aria-label="Gallery rooms">
          {ROOMS.map((r, i) => (
            <button
              key={r.id}
              type="button"
              className={`riders-room-plate ${activeRoom === i ? "is-active" : ""}`}
              onClick={() => jumpToRoom(i)}
            >
              <span>{r.label}</span>
            </button>
          ))}
        </nav>

        {/* Screen-reader copy of wall text */}
        <div className="visually-hidden">
          <h3>Ridden by Passion — Riders Gallery</h3>
          {GALLERY_PHOTOS.map((g, i) => (
            <p key={i}>{g.caption}</p>
          ))}
          {PROMISES.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </div>

      {/* Tilted Offers Band lying across the seam */}
      <div className="offers-band-wrap" aria-hidden="true">
        <div ref={offersTrackRef} className="offers-band-track">
          {[...OFFERS, ...OFFERS].map((offer, i) => (
            <span key={i} className="offers-band-item">
              <span className="offers-band-slashes">{"////"}</span>
              <span>{offer}</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
