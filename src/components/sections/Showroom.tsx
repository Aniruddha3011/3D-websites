"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { BIKES, Bike, FINISHES, FinishId, LIGHTING, LightingId } from "@/lib/bikes";
import { cartStore } from "@/lib/store";
import { getLenis, gsap, ScrollTrigger, scrollTo } from "@/lib/scroll";
import { prefersReducedMotion } from "@/lib/sleep";
import Headline from "@/components/ui/Headline";
import Paragraph from "@/components/ui/Paragraph";
import Odometer from "@/components/ui/Odometer";
import { Button } from "@/components/ui/Button";
import "./Showroom.css";

interface LookPreset {
  keyColor: THREE.Color;
  keyDir: THREE.Vector3;
  keyStrength: number;
  fillColor: THREE.Color;
  rimColor: THREE.Color;
  rimStrength: number;
  wallLow: THREE.Color;
  wallMid: THREE.Color;
  wallHigh: THREE.Color;
  spotColor: THREE.Color;
  numeralColor: THREE.Color;
  numeralGlow: number;
  headlight: number;
  railColor: THREE.Color;
  fogColor: THREE.Color;
}

const LOOKS: Record<LightingId, LookPreset> = {
  studio: {
    keyColor: new THREE.Color("#fffcf7"),
    keyDir: new THREE.Vector3(0.25, 0.85, 0.5),
    keyStrength: 1.08,
    fillColor: new THREE.Color("#d0d3d8"),
    rimColor: new THREE.Color("#ffffff"),
    rimStrength: 0.45,
    wallLow: new THREE.Color("#1f2024"),
    wallMid: new THREE.Color("#454850"),
    wallHigh: new THREE.Color("#6e727c"),
    spotColor: new THREE.Color("#ffffff"),
    numeralColor: new THREE.Color("#ff6600"),
    numeralGlow: 0.15,
    headlight: 0.15,
    railColor: new THREE.Color("#ffffff"),
    fogColor: new THREE.Color("#121316"),
  },
  sunset: {
    keyColor: new THREE.Color("#ff9d47"),
    keyDir: new THREE.Vector3(0.85, 0.28, 0.42),
    keyStrength: 1.15,
    fillColor: new THREE.Color("#3a284c"),
    rimColor: new THREE.Color("#ff6600"),
    rimStrength: 0.72,
    wallLow: new THREE.Color("#1b1024"),
    wallMid: new THREE.Color("#5c2618"),
    wallHigh: new THREE.Color("#d9631e"),
    spotColor: new THREE.Color("#ffb26b"),
    numeralColor: new THREE.Color("#ff7b24"),
    numeralGlow: 0.35,
    headlight: 0.3,
    railColor: new THREE.Color("#ff8833"),
    fogColor: new THREE.Color("#1a1018"),
  },
  night: {
    keyColor: new THREE.Color("#7aa7ff"),
    keyDir: new THREE.Vector3(-0.3, 0.7, 0.65),
    keyStrength: 0.75,
    fillColor: new THREE.Color("#0f1a2d"),
    rimColor: new THREE.Color("#5aa4ff"),
    rimStrength: 0.82,
    wallLow: new THREE.Color("#060910"),
    wallMid: new THREE.Color("#0d1a30"),
    wallHigh: new THREE.Color("#152c52"),
    spotColor: new THREE.Color("#4d8cff"),
    numeralColor: new THREE.Color("#ff6600"),
    numeralGlow: 0.95,
    headlight: 1.0,
    railColor: new THREE.Color("#4d94ff"),
    fogColor: new THREE.Color("#070a10"),
  },
};

const LINEUP_LOOK: LookPreset = {
  ...LOOKS.studio,
  wallLow: new THREE.Color("#140904"),
  wallMid: new THREE.Color("#4a1b07"),
  wallHigh: new THREE.Color("#6e2908"),
  spotColor: new THREE.Color("#ff6600"),
  railColor: new THREE.Color("#ff8844"),
  fogColor: new THREE.Color("#0b0b0c"),
  headlight: 0.35,
};

// Order matching reference screenshot 03-choose-your-bike: RC390, 390, 350, 1390, 1290
const LINEUP_ORDER = [
  "ktm-rc-390",
  "ktm-390-enduro-r",
  "ktm-350-exc-f",
  "ktm-1390-super-duke-r",
  "ktm-1290-super-adventure-s",
];

const BIKE_VERT = `
  varying vec2 vUv;
  varying vec3 vNormalView;
  uniform float uRelief;
  uniform float uDip;
  uniform float uBlur;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Subtle 3D curvature & relief along Z so camera orbit reveals depth
    float cx = (uv.x - 0.5) * 2.0;
    float cy = (uv.y - 0.5) * 2.0;
    float belly = max(0.0, 1.0 - (cx * cx * 0.65 + cy * cy * 0.8));
    pos.z += belly * uRelief;

    // Braking nose dip around front/center
    pos.y += pos.x * sin(uDip);

    vNormalView = normalize(normalMatrix * vec3(cx * 0.25, cy * 0.25, 1.0));
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const BIKE_FRAG = `
  uniform sampler2D uMap;
  uniform float uAlphaCutoff;
  uniform float uKeyOutWhite;
  uniform float uFlipX;
  uniform float uDim;
  uniform float uBlur;
  uniform vec3 uKeyColor;
  uniform vec3 uKeyDir;
  uniform float uKeyStrength;
  uniform vec3 uFillColor;
  uniform vec3 uRimColor;
  uniform float uRimStrength;
  uniform vec3 uFinishColor;
  uniform float uFinishAmount;
  uniform float uHeadlight;
  uniform vec2 uHeadlightPos;
  uniform float uMirror;

  varying vec2 vUv;
  varying vec3 vNormalView;

  vec4 sampleBike(vec2 uv) {
    vec4 tex = texture2D(uMap, uv);
    if (uKeyOutWhite > 0.5) {
      float lum = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
      float maxC = max(tex.r, max(tex.g, tex.b));
      float minC = min(tex.r, min(tex.g, tex.b));
      float sat = maxC > 0.001 ? (maxC - minC) / maxC : 0.0;
      float bg = smoothstep(0.86, 0.96, lum) * (1.0 - smoothstep(0.04, 0.14, sat));
      tex.a *= (1.0 - bg);
    }
    return tex;
  }

  void main() {
    vec2 uv = vUv;
    if (uFlipX > 0.5) {
      uv.x = 1.0 - uv.x;
    }
    if (uMirror > 0.5) {
      uv.y = 1.0 - uv.y;
      uv.x += sin(uv.y * 42.0) * 0.004 * (1.0 - uv.y);
    }

    vec4 tex = sampleBike(uv);
    if (uBlur > 0.001) {
      vec4 acc = tex;
      for (int i = -2; i <= 2; i++) {
        if (i != 0) {
          acc += sampleBike(uv + vec2(float(i) * uBlur * 0.008, 0.0));
        }
      }
      tex = acc / 5.0;
    }

    if (tex.a < uAlphaCutoff) discard;

    vec3 col = tex.rgb;

    // Hue-preserving bodywork repainting
    if (uFinishAmount > 0.001) {
      float maxC = max(col.r, max(col.g, col.b));
      float minC = min(col.r, min(col.g, col.b));
      float sat = maxC > 0.001 ? (maxC - minC) / maxC : 0.0;
      float isOrange = step(col.g, col.r) * step(col.b, col.g)
        * smoothstep(0.32, 0.62, sat)
        * smoothstep(0.14, 0.28, maxC);
      float shade = pow(maxC, 1.15);
      vec3 painted = uFinishColor * shade + vec3(pow(max(0.0, minC), 2.5) * 0.35);
      col = mix(col, painted, isOrange * uFinishAmount);
    }

    // Lighting
    vec3 N = normalize(vNormalView);
    float ndl = max(0.0, dot(N, normalize(uKeyDir))) * 0.6 + 0.4;
    vec3 lit = col * (uFillColor * 0.42 + uKeyColor * uKeyStrength * ndl);

    // Rim light on silhouette
    float rim = pow(1.0 - abs(N.z), 2.2) * uRimStrength;
    lit += uRimColor * rim * 0.35;

    // Headlight glow
    float hd = length((uv - uHeadlightPos) * vec2(1.0, 1.3));
    float headGlow = exp(-hd * 16.0) * uHeadlight;
    lit += vec3(1.0, 0.92, 0.8) * headGlow * 1.35;

    lit *= uDim;

    float alpha = tex.a;
    if (uMirror > 0.5) {
      alpha *= smoothstep(0.15, 0.98, vUv.y) * 0.34;
    }

    gl_FragColor = vec4(lit, alpha);
  }
`;

function createNumeralTexture(text: string, colorHex: string, glow: number): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.font = '900 360px "Saira", system-ui, sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (glow > 0.05) {
    ctx.shadowColor = colorHex;
    ctx.shadowBlur = 45 * glow;
  }
  ctx.fillStyle = colorHex;
  ctx.fillText(text, canvas.width / 2, canvas.height / 2 + 12);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export default function Showroom() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const slatsRef = useRef<HTMLDivElement>(null);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [finish, setFinish] = useState<FinishId>("factory-orange");
  const [lighting, setLighting] = useState<LightingId>("studio");
  const [dragging, setDragging] = useState(false);
  const [arrived, setArrived] = useState(false);
  const [cartAdded, setCartAdded] = useState(false);
  const labelBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const selectedRef = useRef<string | null>(null);
  const hoveredRef = useRef<string | null>(null);
  const finishRef = useRef<FinishId>("factory-orange");
  const lightingRef = useRef<LightingId>("studio");
  const dragOffsetRef = useRef(0);
  const arrivalStartRef = useRef<number | null>(null);
  const lastOpenerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    selectedRef.current = selectedId;
    hoveredRef.current = hoveredId;
    finishRef.current = finish;
    lightingRef.current = lighting;
  }, [selectedId, hoveredId, finish, lighting]);

  const selectedBike: Bike | undefined = selectedId ? BIKES.find((b) => b.id === selectedId) : undefined;

  // Sync cart status for current bike + finish
  useEffect(() => {
    const check = () => {
      if (!selectedId) {
        setCartAdded(false);
        return;
      }
      const items = cartStore.get().items;
      setCartAdded(items.some((i) => i.bikeId === selectedId && i.finishId === finish));
    };
    check();
    return cartStore.subscribe(check);
  }, [selectedId, finish]);

  // Open a bike in configurator
  const openConfigurator = useCallback((bikeId: string, instant = false) => {
    lastOpenerRef.current = document.activeElement as HTMLElement | null;
    setSelectedId(bikeId);
    setFinish("factory-orange");
    setLighting("studio");
    dragOffsetRef.current = 0;
    const lenis = getLenis();
    if (lenis) lenis.stop();
    if (instant) {
      arrivalStartRef.current = performance.now() - 10000;
      setArrived(true);
    }
  }, []);

  const closeConfigurator = useCallback(() => {
    setSelectedId(null);
    dragOffsetRef.current = 0;
    const lenis = getLenis();
    if (lenis) lenis.start();
    setTimeout(() => {
      lastOpenerRef.current?.focus();
    }, 50);
  }, []);

  // Escape closes configurator
  useEffect(() => {
    if (!selectedId) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeConfigurator();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selectedId, closeConfigurator]);

  // Global ktm:open-bike event with 5 orange slats transition (Pseudocode 15)
  useEffect(() => {
    const onOpenBike = (e: Event) => {
      const detail = (e as CustomEvent<{ bikeId: string }>).detail;
      if (!detail?.bikeId) return;
      const slatsEl = slatsRef.current;
      const bars = slatsEl ? Array.from(slatsEl.querySelectorAll<HTMLElement>(".slat-bar")) : [];

      if (bars.length && !prefersReducedMotion()) {
        gsap
          .timeline()
          .set(bars, { transformOrigin: "left center", scaleX: 0 })
          .to(bars, {
            scaleX: 1,
            duration: 0.36,
            stagger: 0.05,
            ease: "power3.inOut",
          })
          .call(() => {
            scrollTo("showroom", { duration: 0.05 });
            openConfigurator(detail.bikeId, true);
          })
          .set(bars, { transformOrigin: "right center" })
          .to(bars, {
            scaleX: 0,
            duration: 0.38,
            stagger: 0.05,
            ease: "power3.inOut",
          });
      } else {
        scrollTo("showroom", { duration: 0.6 });
        openConfigurator(detail.bikeId, true);
      }
    };

    window.addEventListener("ktm:open-bike", onOpenBike);
    return () => window.removeEventListener("ktm:open-bike", onOpenBike);
  }, [openConfigurator]);

  // Three.js scene setup
  useEffect(() => {
    const canvas = canvasRef.current;
    const section = sectionRef.current;
    if (!canvas || !section) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0b0b0c");
    const fog = new THREE.FogExp2("#0b0b0c", 0.042);
    scene.fog = fog;

    const camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.1, 80);
    camera.position.set(0, 1.65, 9.6);

    // Back wall of vertical slats
    const wallGroup = new THREE.Group();
    const slatGeo = new THREE.BoxGeometry(0.46, 8, 0.18);
    const slatMat = new THREE.MeshBasicMaterial({ color: "#2b160b" });
    for (let i = -24; i <= 24; i++) {
      const m = new THREE.Mesh(slatGeo, slatMat);
      m.position.set(i * 0.56, 4, -4.6);
      wallGroup.add(m);
    }
    scene.add(wallGroup);

    // Glossy floor
    const floorGeo = new THREE.PlaneGeometry(40, 26);
    const floorMat = new THREE.MeshBasicMaterial({ color: "#0f1012" });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    // 4 ceiling light rails
    const railMat = new THREE.MeshBasicMaterial({ color: "#ff8844" });
    const rails: THREE.Mesh[] = [];
    for (let i = 0; i < 4; i++) {
      const r = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 10), railMat);
      r.position.set(-4.5 + i * 3.0, 4.4, -0.5);
      r.rotation.y = (i - 1.5) * 0.08;
      scene.add(r);
      rails.push(r);
    }

    // 260 slow dust points
    const dustCount = 260;
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPositions[i * 3] = (Math.random() - 0.5) * 18;
      dustPositions[i * 3 + 1] = Math.random() * 4.5 + 0.1;
      dustPositions[i * 3 + 2] = (Math.random() - 0.5) * 10;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));
    const dustMat = new THREE.PointsMaterial({ color: "#ffd8b8", size: 0.03, transparent: true, opacity: 0.45 });
    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);

    // Giant 3D numeral behind configured bike
    const numeralMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const numeralMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 2.9), numeralMat);
    numeralMesh.position.set(-0.85, 1.45, -1.8);
    scene.add(numeralMesh);

    const numeralReflectMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const numeralReflect = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 2.9), numeralReflectMat);
    numeralReflect.scale.y = -1;
    numeralReflect.position.set(-0.85, -1.45, -1.8);
    scene.add(numeralReflect);

    let lastNumeralKey = "";

    // Build 5 bikes + parking slots + floor mirrors
    const texLoader = new THREE.TextureLoader();
    const orderedBikes = LINEUP_ORDER.map((id) => BIKES.find((b) => b.id === id)!);

    interface BikeObj {
      bike: Bike;
      group: THREE.Group;
      mesh: THREE.Mesh;
      mirror: THREE.Mesh;
      mat: THREE.ShaderMaterial;
      mirrorMat: THREE.ShaderMaterial;
      slot: THREE.LineLoop;
      basePos: THREE.Vector3;
      stopTime: number;
    }

    const bikeObjs: BikeObj[] = orderedBikes.map((bike, idx) => {
      const col = idx - 2; // -2, -1, 0, 1, 2
      const bx = col * 2.75;
      const bz = Math.abs(col) === 2 ? 0.25 : Math.abs(col) === 1 ? 0.55 : 0.95;

      // Painted parking slot
      const slotPts = [
        new THREE.Vector3(-1.15, 0.004, -0.55),
        new THREE.Vector3(1.15, 0.004, -0.55),
        new THREE.Vector3(1.25, 0.004, 0.55),
        new THREE.Vector3(-1.05, 0.004, 0.55),
      ];
      const slotGeo = new THREE.BufferGeometry().setFromPoints(slotPts);
      const slot = new THREE.LineLoop(
        slotGeo,
        new THREE.LineBasicMaterial({ color: "#e8e4dd", transparent: true, opacity: 0.45 })
      );
      slot.position.set(bx, 0, bz);
      scene.add(slot);

      const tex = texLoader.load(bike.photo);
      tex.colorSpace = THREE.SRGBColorSpace;
      const isStudioWhitePng = bike.photo.endsWith(".png");

      const uniforms = {
        uMap: { value: tex },
        uAlphaCutoff: { value: 0.08 },
        uKeyOutWhite: { value: isStudioWhitePng ? 1.0 : 0.0 },
        uFlipX: { value: bike.flipX ? 1.0 : 0.0 },
        uDim: { value: 1.0 },
        uBlur: { value: 0.0 },
        uRelief: { value: 0.22 },
        uDip: { value: 0.0 },
        uKeyColor: { value: LINEUP_LOOK.keyColor.clone() },
        uKeyDir: { value: LINEUP_LOOK.keyDir.clone() },
        uKeyStrength: { value: LINEUP_LOOK.keyStrength },
        uFillColor: { value: LINEUP_LOOK.fillColor.clone() },
        uRimColor: { value: LINEUP_LOOK.rimColor.clone() },
        uRimStrength: { value: LINEUP_LOOK.rimStrength },
        uFinishColor: { value: new THREE.Color("#ff6600") },
        uFinishAmount: { value: 0.0 },
        uHeadlight: { value: 0.2 },
        uHeadlightPos: { value: new THREE.Vector2(bike.headlight.x, 1.0 - bike.headlight.y) },
        uMirror: { value: 0.0 },
      };

      const mat = new THREE.ShaderMaterial({
        vertexShader: BIKE_VERT,
        fragmentShader: BIKE_FRAG,
        uniforms,
        transparent: true,
        depthWrite: true,
      });

      const mirrorUniforms = THREE.UniformsUtils.clone(uniforms);
      mirrorUniforms.uMap.value = tex;
      mirrorUniforms.uMirror.value = 1.0;
      const mirrorMat = new THREE.ShaderMaterial({
        vertexShader: BIKE_VERT,
        fragmentShader: BIKE_FRAG,
        uniforms: mirrorUniforms,
        transparent: true,
        depthWrite: false,
      });

      const aspect = bike.photoWidth / bike.photoHeight;
      const h = 1.72;
      const w = h * aspect;
      const geo = new THREE.PlaneGeometry(w, h, 48, 36);

      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.y = h * 0.44;

      const mirror = new THREE.Mesh(geo, mirrorMat);
      mirror.position.y = -h * 0.44;

      const group = new THREE.Group();
      group.add(mesh);
      group.add(mirror);
      group.position.set(bx, 0, bz);
      scene.add(group);

      return {
        bike,
        group,
        mesh,
        mirror,
        mat,
        mirrorMat,
        slot,
        basePos: new THREE.Vector3(bx, 0, bz),
        stopTime: 1.1 + idx * 0.22,
      };
    });

    // Resize handler
    const onResize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      renderer.setSize(rect.width, rect.height, false);
      camera.aspect = rect.width / rect.height;
      camera.updateProjectionMatrix();
    };
    onResize();
    window.addEventListener("resize", onResize);

    // Trigger ride-in arrival when section approaches
    const st = ScrollTrigger.create({
      trigger: section,
      start: "top 70%",
      onEnter: () => {
        if (arrivalStartRef.current === null) {
          arrivalStartRef.current = prefersReducedMotion()
            ? performance.now() - 10000
            : performance.now();
        }
      },
      onLeaveBack: () => {
        arrivalStartRef.current = null;
        setArrived(false);
      },
    });

    // Cursor sway
    let swayX = 0;
    let swayY = 0;
    const onPointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      swayX = nx * 0.22;
      swayY = -ny * 0.08;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    // Animation loop (stops when section is .asleep)
    let raf = 0;
    let focus = 0;
    let finishAmt = 0;
    const currFinishColor = new THREE.Color("#ff6600");
    const currLook: LookPreset = {
      ...LINEUP_LOOK,
      keyColor: LINEUP_LOOK.keyColor.clone(),
      keyDir: LINEUP_LOOK.keyDir.clone(),
      fillColor: LINEUP_LOOK.fillColor.clone(),
      rimColor: LINEUP_LOOK.rimColor.clone(),
      wallLow: LINEUP_LOOK.wallLow.clone(),
      wallMid: LINEUP_LOOK.wallMid.clone(),
      wallHigh: LINEUP_LOOK.wallHigh.clone(),
      spotColor: LINEUP_LOOK.spotColor.clone(),
      numeralColor: LINEUP_LOOK.numeralColor.clone(),
      railColor: LINEUP_LOOK.railColor.clone(),
      fogColor: LINEUP_LOOK.fogColor.clone(),
    };

    let lastTime = performance.now();
    const projVec = new THREE.Vector3();
    let renderedOnce = false;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (renderedOnce && section.classList.contains("asleep")) return;
      renderedOnce = true;

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const easeRate = (r: number) => 1 - Math.exp(-r * dt);

      const selId = selectedRef.current;
      const hovId = hoveredRef.current;
      const isUpright = window.innerHeight > window.innerWidth * 1.05;

      const targetFocus = selId ? 1 : 0;
      focus += (targetFocus - focus) * easeRate(selId ? 4.5 : 5.5);

      // Update look preset smoothly
      const targetLook = selId ? LOOKS[lightingRef.current] : LINEUP_LOOK;
      const lr = easeRate(5);
      currLook.keyColor.lerp(targetLook.keyColor, lr);
      currLook.keyDir.lerp(targetLook.keyDir, lr);
      currLook.keyStrength += (targetLook.keyStrength - currLook.keyStrength) * lr;
      currLook.fillColor.lerp(targetLook.fillColor, lr);
      currLook.rimColor.lerp(targetLook.rimColor, lr);
      currLook.rimStrength += (targetLook.rimStrength - currLook.rimStrength) * lr;
      currLook.wallLow.lerp(targetLook.wallLow, lr);
      currLook.wallMid.lerp(targetLook.wallMid, lr);
      currLook.wallHigh.lerp(targetLook.wallHigh, lr);
      currLook.numeralColor.lerp(targetLook.numeralColor, lr);
      currLook.numeralGlow += (targetLook.numeralGlow - currLook.numeralGlow) * lr;
      currLook.headlight += (targetLook.headlight - currLook.headlight) * lr;
      currLook.railColor.lerp(targetLook.railColor, lr);
      currLook.fogColor.lerp(targetLook.fogColor, lr);

      slatMat.color.copy(currLook.wallMid);
      railMat.color.copy(currLook.railColor);
      fog.color.copy(currLook.fogColor);
      scene.background = currLook.wallLow;

      // Finish repaint
      const fin = FINISHES.find((f) => f.id === finishRef.current) || FINISHES[0];
      const targetFinAmt = selId && finishRef.current !== "factory-orange" ? 0.92 : 0.0;
      finishAmt += (targetFinAmt - finishAmt) * easeRate(6);
      currFinishColor.lerp(new THREE.Color(fin.hex), easeRate(6));

      // Camera pose blend
      const lineupCamZ = isUpright ? 16.2 : 9.4;
      const lineupCamY = isUpright ? 3.8 : 1.55;
      const cfgCamX = isUpright ? 0 : 1.05 + dragOffsetRef.current * 2.2;
      const cfgCamY = isUpright ? 1.2 : 1.18;
      const cfgCamZ = isUpright ? 5.8 : 4.25;

      camera.position.x = THREE.MathUtils.lerp(0, cfgCamX, focus) + swayX * (1 - focus * 0.5);
      camera.position.y = THREE.MathUtils.lerp(lineupCamY, cfgCamY, focus) + swayY * 0.5;
      camera.position.z = THREE.MathUtils.lerp(lineupCamZ, cfgCamZ, focus);
      camera.lookAt(
        THREE.MathUtils.lerp(0, isUpright ? 0 : 0.35, focus),
        THREE.MathUtils.lerp(isUpright ? 0.55 : 0.85, 0.85, focus),
        0
      );

      // Update numeral behind selected bike
      if (selId && focus > 0.05) {
        const b = BIKES.find((x) => x.id === selId);
        if (b) {
          const nKey = `${b.numeral}-${lightingRef.current}`;
          if (nKey !== lastNumeralKey) {
            lastNumeralKey = nKey;
            const nColor = "#" + currLook.numeralColor.getHexString();
            const tex = createNumeralTexture(b.numeral, nColor, targetLook.numeralGlow);
            numeralMat.map = tex;
            numeralMat.needsUpdate = true;
            numeralReflectMat.map = tex;
            numeralReflectMat.needsUpdate = true;
          }
          const rise = THREE.MathUtils.lerp(-2.4, 1.38, focus);
          numeralMesh.position.set(isUpright ? 0 : -0.75, rise, -1.6);
          numeralMat.opacity = focus;
          numeralReflect.position.set(isUpright ? 0 : -0.75, -rise, -1.6);
          numeralReflectMat.opacity = focus * 0.25;
        }
      } else {
        numeralMat.opacity = 0;
        numeralReflectMat.opacity = 0;
      }

      // Arrival physics & per-bike update
      const arrT = arrivalStartRef.current ? (now - arrivalStartRef.current) / 1000 : -1;
      if (arrT > 2.2 && !arrived) setArrived(true);

      const rect = canvas.getBoundingClientRect();

      bikeObjs.forEach((obj, idx) => {
        const isSel = obj.bike.id === selId;
        const isHov = obj.bike.id === hovId;

        // Arrival ride-in
        let rideX = 0;
        let dip = 0;
        let blur = 0;
        if (arrT < 0) {
          rideX = -16;
        } else if (arrT < obj.stopTime) {
          const left = obj.stopTime - arrT;
          const braking = 1.1;
          const speed = 13;
          const dist = left < braking ? (speed * left * left) / (2 * braking) : speed * (left - braking / 2);
          rideX = -dist;
          blur = left < braking ? (left / braking) * 0.85 : 1.0;
          dip = left < braking ? -0.045 * Math.sin((left / braking) * Math.PI) : 0;
        } else {
          const since = arrT - obj.stopTime;
          if (since < 1.2) {
            dip = 0.024 * Math.exp(-5 * since) * Math.cos(10 * since);
          }
        }

        // Target position: line-up vs configurator
        let tx = obj.basePos.x + rideX;
        let tz = obj.basePos.z;
        if (isUpright && !selId) {
          const row = Math.floor(idx / 2);
          const col2 = idx % 2;
          tx = (row === 2 ? 0 : col2 === 0 ? -1.35 : 1.35) + rideX;
          tz = (row - 1) * 2.7;
        }
        if (focus > 0.01) {
          if (isSel) {
            tx = THREE.MathUtils.lerp(tx, isUpright ? 0 : -0.65, focus);
            tz = THREE.MathUtils.lerp(tz, 0.4, focus);
          } else {
            const side = obj.basePos.x < 0 ? -1 : 1;
            tx = THREE.MathUtils.lerp(tx, tx + side * 7.5, focus);
          }
        }

        if (isHov && !selId) tz += 0.35;

        obj.group.position.x += (tx - obj.group.position.x) * easeRate(8);
        obj.group.position.z += (tz - obj.group.position.z) * easeRate(8);

        // Dimming & uniforms
        let dim = 1.0;
        if (selId) {
          dim = isSel ? 1.0 : Math.max(0, 1.0 - focus * 1.3);
        } else if (hovId) {
          dim = isHov ? 1.08 : 0.48;
        }

        const u = obj.mat.uniforms;
        u.uDim.value = dim;
        u.uBlur.value = blur;
        u.uDip.value = dip;
        u.uKeyColor.value.copy(currLook.keyColor);
        u.uKeyDir.value.copy(currLook.keyDir);
        u.uKeyStrength.value = currLook.keyStrength;
        u.uFillColor.value.copy(currLook.fillColor);
        u.uRimColor.value.copy(currLook.rimColor);
        u.uRimStrength.value = currLook.rimStrength;
        u.uFinishColor.value.copy(currFinishColor);
        u.uFinishAmount.value = isSel ? finishAmt : 0;
        u.uHeadlight.value = isHov || (isSel && currLook.headlight > 0.2) ? Math.max(0.75, currLook.headlight) : currLook.headlight * 0.4;

        // Sync mirror uniforms
        const mu = obj.mirrorMat.uniforms;
        mu.uDim.value = dim;
        mu.uBlur.value = blur;
        mu.uFinishColor.value.copy(currFinishColor);
        mu.uFinishAmount.value = u.uFinishAmount.value;

        (obj.slot.material as THREE.LineBasicMaterial).opacity = Math.max(0, 0.42 * (1 - focus));

        // Project label button to screen space during line-up (direct DOM update, zero React re-renders)
        if (focus < 0.3 && rect.width > 0) {
          projVec.set(obj.group.position.x, -0.05, obj.group.position.z);
          projVec.project(camera);
          const btn = labelBtnRefs.current[obj.bike.id];
          if (btn) {
            const x = (projVec.x * 0.5 + 0.5) * rect.width;
            const y = (-projVec.y * 0.5 + 0.5) * rect.height + 6;
            btn.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, 0)`;
            btn.style.opacity = "1";
          }
        }
      });

      // Dust drift
      dust.rotation.y += dt * 0.025;
      renderer.render(scene, camera);
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      st.kill();
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointerMove);
      renderer.dispose();
    };
  }, [arrived]);

  // Dragging in configurator
  const dragStartX = useRef(0);
  const dragBase = useRef(0);
  const onPointerDown = (e: React.PointerEvent) => {
    if (!selectedId) return;
    setDragging(true);
    dragStartX.current = e.clientX;
    dragBase.current = dragOffsetRef.current;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onPointerMoveCanvas = (e: React.PointerEvent) => {
    if (!dragging || !selectedId) return;
    const dx = (e.clientX - dragStartX.current) / Math.max(300, window.innerWidth * 0.4);
    dragOffsetRef.current = Math.max(-1, Math.min(1, dragBase.current - dx));
  };
  const onPointerUp = () => setDragging(false);

  const activeFinishObj = FINISHES.find((f) => f.id === finish) || FINISHES[0];

  return (
    <section ref={sectionRef} id="showroom" className="showroom-section">
      <div className="showroom-pin">
        <canvas
          ref={canvasRef}
          className={`showroom-canvas ${dragging ? "is-dragging" : ""}`}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMoveCanvas}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        />

        <div className={`showroom-lineup-head ${selectedId ? "is-hidden" : ""}`}>
          <Headline text="Choose your KTM" as="h2" className="showroom-title" />
          <Paragraph text="Select a bike to configure it." className="showroom-sub" />
        </div>

        <div className={`showroom-labels ${selectedId ? "is-hidden" : ""}`}>
          {BIKES.map((b) => {
            const isDimmed = hoveredId !== null && hoveredId !== b.id;
            return (
              <button
                key={b.id}
                ref={(el) => {
                  labelBtnRefs.current[b.id] = el;
                }}
                type="button"
                className={`showroom-bike-btn ${isDimmed ? "is-dimmed" : ""}`}
                style={{ left: 0, top: 0, opacity: 0 }}
                onMouseEnter={() => setHoveredId(b.id)}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => setHoveredId(b.id)}
                onBlur={() => setHoveredId(null)}
                onClick={() => openConfigurator(b.id)}
              >
                <span className="showroom-bike-name">{b.name}</span>
                <span className="showroom-bike-price">{b.priceLabel}</span>
                <span className="showroom-bike-line" aria-hidden="true" />
              </button>
            );
          })}
        </div>

        <aside
          className={`config-panel ${selectedId ? "is-open" : ""}`}
          aria-label="Bike configurator"
          aria-hidden={!selectedId}
        >
          {selectedBike && (
            <>
              <button type="button" className="config-back" onClick={closeConfigurator}>
                <span aria-hidden="true">←</span> Back to all bikes
              </button>

              <div>
                <Headline
                  text={selectedBike.name}
                  as="h3"
                  className="config-name"
                  active={Boolean(selectedId)}
                />
                <div className="config-price">
                  <Odometer value={selectedBike.priceLabel} />
                </div>
              </div>

              <div>
                <div className="config-group-head">
                  <span className="config-group-title">Finish</span>
                  <span className="config-group-val">{activeFinishObj.label}</span>
                </div>
                <div className="config-swatches" role="radiogroup" aria-label="Bike finish">
                  {FINISHES.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      role="radio"
                      aria-checked={finish === f.id}
                      aria-label={f.label}
                      className={`config-swatch ${finish === f.id ? "is-active" : ""}`}
                      style={{ backgroundColor: f.hex }}
                      onClick={() => setFinish(f.id)}
                    />
                  ))}
                </div>
              </div>

              <div>
                <div className="config-group-head">
                  <span className="config-group-title">Lighting</span>
                </div>
                <div className="config-lighting" role="radiogroup" aria-label="Showroom lighting">
                  {LIGHTING.map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      role="radio"
                      aria-checked={lighting === l.id}
                      className={`config-light-btn ${lighting === l.id ? "is-active" : ""}`}
                      onClick={() => setLighting(l.id)}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="config-specs">
                {selectedBike.specs.rows.map((r) => (
                  <div key={r.label} className="config-spec-row">
                    <span className="config-spec-lbl">{r.label}</span>
                    <span className="config-spec-val">{r.value}</span>
                  </div>
                ))}
              </div>

              <div className="config-foot">
                <Button
                  label={cartAdded ? "View cart" : "Add to cart"}
                  variant="orange"
                  halo
                  onClick={() => {
                    if (cartAdded) {
                      cartStore.setOpen(true);
                    } else {
                      cartStore.add({
                        bikeId: selectedBike.id,
                        finishId: finish,
                        price: selectedBike.price,
                        name: selectedBike.name,
                        numeral: selectedBike.numeral,
                      });
                    }
                  }}
                />
                <p className="config-hint">Drag the bike to look around it.</p>
              </div>
            </>
          )}
        </aside>
      </div>

      {/* 5 orange slats transition */}
      <div ref={slatsRef} className="slats-overlay" aria-hidden="true">
        <div className="slat-bar" />
        <div className="slat-bar" />
        <div className="slat-bar" />
        <div className="slat-bar" />
        <div className="slat-bar" />
      </div>
    </section>
  );
}
