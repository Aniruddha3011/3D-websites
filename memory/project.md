---
name: project
description: KTM Bikeville showroom recreation project overview and constraints
metadata:
  type: project
---

# KTM Bikeville — reference recreation

**What we're building:** a one-page, scroll-driven 3D motorcycle showroom recreating the KTM Bikeville reference documented at https://github.com/alagappan567/ktm-bikeville-showcase (README, prompts.md, pseudocode.md, how-we-made.md, screenshots/01-hero..12-footer). That repo contains documentation + screenshots only — no source code and no original image/video assets.

**Stack (fixed by brief):** Next.js App Router + React + TypeScript, raw Three.js (no 3D wrapper libraries), GSAP + GSAP ScrollTrigger, Lenis smooth scroll (desktop only), plain CSS per component (no CSS frameworks, no component libraries, no state library), custom WebGL shaders where required, client-side cart only (no backend).

**Design system (from reference docs):**
- Ink #0b0b0c, coal #151517, steel #8f9297, bone #e8e4dd, warm white #f7f5f2, KTM orange #ff6600, deep orange #d94e00, hot (moving text colour)
- Side gutter 4% wide, clamped 20–72px; one ease `cubic-bezier(0.16, 1, 0.3, 1)`
- Font: Saira (variable width axis 50–125%); headlines weight 900, width 62%, uppercase, line-height 0.84; body 17px/1.5

**Section order:** 1 preloader (logo film ~2s), 2 floating navigation pill, 3 cinematic hero film (300 frames, scroll-driven), 4 five-bike showroom + configurator, 5 riders gallery corridor (80m, 4 rooms: Dirt/Track/Street/Trust), 6 motorcycle types (5 leaning garage doors), 7 engineering film (exploded bike, 300 frames), 8 rider blogs & reels (circular wheel + viewer), 9 buy/sell trade section, 10 footer & final ride (RC 390), 11 shopping cart dialog.

**Key constraints:** no sideways overflow; pinned sections must clear phone address bars; layout chosen by screen shape (upright/wide/low), not width alone; animate only transform and opacity where possible; stop off-screen scenes/loops/videos; reduced-motion support; keyboard/screen-reader accessible; first frame of films is a normal HTML image; coarse-to-fine frame loading.

**Missing assets:** reference repo has NO original motorcycle photos, cut-outs, depth/normal maps, hero/engineering frames, rider photos/videos, or logo files. All real KTM media must be sourced/licensed separately. Planned approach: build with clearly-marked placeholder assets + an ASSETS.md manifest so real assets drop in later. See memory/assets-plan.md.

**Work status:** docs read and analyzed (prompts 0–27, pseudocode, how-we-made). Next: scaffold Next.js project, design system, then implement sections in documented order. Live at d:\3DBike Showroom (no git repo yet).
