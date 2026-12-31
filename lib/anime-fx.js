/*
 * Mirage anime-scene ambient effects (v0.11, extended in v0.12).
 *
 * Lightweight Canvas 2D particles layered over the anime wallpapers:
 *   hills    — cherry petals (depth, rotation, sway) + drifting sunlight
 *   coast    — sea-glitter sparkles, gliding gulls, breathing afterglow
 *   night    — twinkling stars, fireflies, an occasional meteor, lake shimmer
 *   magnolia — magnolia petals drifting down from the canopy, a faint breeze
 *              breathing through boughs and blossoms, soft sun patches swaying
 *              on the white wall, a breathing sky halo; the slow camera drift
 *              is the shared CSS `anime-drift` on `.scene`
 *   sky      — 「云屿」: cloud bands sliding sideways, waterfall light streaks,
 *              birds sweeping across, breathing sun halo
 *   jiangnan — 「江南」: water glints, flowing mist, falling peach petals,
 *              willow light and shade swaying over the canal
 *   palace   — 「雪宫」: falling snow with near/far depth, breathing and
 *              flickering lantern glow, the odd plum petal
 *   shrine   — 「森社」: slow-swinging Tyndall shafts, drifting dust motes and
 *              fireflies, twinkling leaf sunlight patches; near leaves sway
 *   butterfly / butterfly-night — 「蝶影」/「蝶影夜」 video loops: a quiet
 *              sprinkle of drifting butterfly-shaped motes (warm gold and
 *              moonlit blue) for when the mp4 is missing or motion is off.
 *
 * Everything is drawn locally from deterministic seeds. The loop follows the
 * same rules as the live wallpapers: only transform/opacity in CSS, about
 * 30fps capped by a frame-rate/blur controller, pauses while the page is
 * hidden, when "背景动效" is off or when prefers-reduced-motion is on, and
 * draws nothing while a custom background is active. When a scene plays its
 * bundled mp4 (see newtab.js) the effect is paused in favour of the video.
 */
(function (root) {
  "use strict";

  const TAU = Math.PI * 2;
  const FRAME_INTERVALS = Object.freeze({
    full: 1000 / 30,
    medium: 1000 / 22,
    low: 1000 / 14
  });
  const MAX_DPR = 1.5;
  const EFFECT_KEY = "mirage.anime.title";
  const EFFECT_TIME = 30000;
  const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function makeCanvas(width, height) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    return canvas;
  }

  function makeGlowSprite(rgb, size) {
    const buffer = makeCanvas(size, size);
    const context = buffer.getContext("2d");
    const half = size / 2;
    const gradient = context.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, "rgba(" + rgb + ", 1)");
    gradient.addColorStop(0.35, "rgba(" + rgb + ", 0.55)");
    gradient.addColorStop(1, "rgba(" + rgb + ", 0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
    return buffer;
  }

  function makePetalSprite(base, edge, dark) {
    const size = 32;
    const buffer = makeCanvas(size, size);
    const context = buffer.getContext("2d");
    context.translate(size / 2, size / 2);
    // Notched petal pointing up.
    context.beginPath();
    context.moveTo(0, -11);
    context.bezierCurveTo(7.5, -8.5, 8.5, 1, 4.2, 7.5);
    context.quadraticCurveTo(2, 9.6, 0, 8.6);
    context.quadraticCurveTo(-2, 9.6, -4.2, 7.5);
    context.bezierCurveTo(-8.5, 1, -7.5, -8.5, 0, -11);
    context.closePath();
    const gradient = context.createLinearGradient(0, -11, 0, 9);
    gradient.addColorStop(0, base);
    gradient.addColorStop(0.6, edge);
    gradient.addColorStop(1, dark);
    context.fillStyle = gradient;
    context.fill();
    context.strokeStyle = "rgba(255, 214, 232, 0.55)";
    context.lineWidth = 0.8;
    context.beginPath();
    context.moveTo(0, -8);
    context.lineTo(0, 6);
    context.stroke();
    return buffer;
  }

  /**
   * Magnolia petal: a cupped, teardrop-like blade (notched tips are a cherry
   * trope), slightly translucent so the sky reads through it as it tumbles.
   */
  function makeMagnoliaPetal(top, mid, base, vein) {
    const size = 48;
    const buffer = makeCanvas(size, size);
    const context = buffer.getContext("2d");
    context.translate(size / 2, size / 2);
    context.beginPath();
    context.moveTo(0, -17);
    context.bezierCurveTo(9.5, -13, 12.5, -1.5, 6.5, 10.5);
    context.quadraticCurveTo(3, 15.5, 0, 15);
    context.quadraticCurveTo(-3, 15.5, -6.5, 10.5);
    context.bezierCurveTo(-12.5, -1.5, -9.5, -13, 0, -17);
    context.closePath();
    const gradient = context.createLinearGradient(-8, -15, 8, 14);
    gradient.addColorStop(0, top);
    gradient.addColorStop(0.55, mid);
    gradient.addColorStop(1, base);
    context.fillStyle = gradient;
    context.fill();
    context.strokeStyle = vein;
    context.lineWidth = 0.8;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(0, -12);
    context.quadraticCurveTo(1.8, -2, 0, 10);
    context.stroke();
    return buffer;
  }

  /**
   * Soft elliptical light patch, baked at half height: sun patches on the
   * white wall and the halo behind the magnolia canopy use it.
   */
  function makePatchSprite(rgb, size, peak) {
    const buffer = makeCanvas(size, size * 0.5);
    const context = buffer.getContext("2d");
    context.translate(size / 2, size * 0.25);
    context.scale(1, 0.5);
    const gradient = context.createRadialGradient(0, 0, 0, 0, 0, size / 2);
    const inner = typeof peak === "number" ? peak : 0.95;
    gradient.addColorStop(0, "rgba(" + rgb + ", " + inner + ")");
    gradient.addColorStop(0.5, "rgba(" + rgb + ", " + (inner * 0.52) + ")");
    gradient.addColorStop(1, "rgba(" + rgb + ", 0)");
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(0, 0, size / 2, 0, TAU);
    context.fill();
    return buffer;
  }

  function makeGullSprite(fill, stroke) {
    const size = 48;
    const buffer = makeCanvas(size, size);
    const context = buffer.getContext("2d");
    context.translate(size / 2, size / 2);
    // Simple two-stroke gull silhouette with a faint body.
    context.fillStyle = fill;
    context.strokeStyle = stroke;
    context.lineWidth = 2;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(-17, 2);
    context.quadraticCurveTo(-9, -10, -2, -1);
    context.quadraticCurveTo(0, 1.5, 2, -1);
    context.quadraticCurveTo(9, -10, 17, 2);
    context.stroke();
    context.beginPath();
    context.ellipse(0, 2.5, 3.4, 2, 0, 0, TAU);
    context.fill();
    return buffer;
  }

  /**
   * 「江南」 peach blossom petal: a small five-lobed blush petal, lighter and
   * rounder than the cherry/magnolia cut-outs.
   */
  function makeBlossomPetal(base, edge, tip) {
    const size = 40;
    const buffer = makeCanvas(size, size);
    const context = buffer.getContext("2d");
    context.translate(size / 2, size / 2);
    context.beginPath();
    context.moveTo(0, -14);
    context.bezierCurveTo(8.5, -13, 12, -3, 7.5, 7);
    context.quadraticCurveTo(3.5, 12.5, 0, 11.5);
    context.quadraticCurveTo(-3.5, 12.5, -7.5, 7);
    context.bezierCurveTo(-12, -3, -8.5, -13, 0, -14);
    context.closePath();
    const gradient = context.createLinearGradient(0, -14, 0, 12);
    gradient.addColorStop(0, tip);
    gradient.addColorStop(0.5, base);
    gradient.addColorStop(1, edge);
    context.fillStyle = gradient;
    context.fill();
    context.strokeStyle = "rgba(255, 255, 255, 0.5)";
    context.lineWidth = 0.7;
    context.beginPath();
    context.moveTo(0, -10);
    context.lineTo(0, 9);
    context.stroke();
    return buffer;
  }

  /** Small four-point diamond for water glints and leaf-sun twinkles. */
  function makeSparkSprite(rgb, size) {
    const buffer = makeCanvas(size, size);
    const context = buffer.getContext("2d");
    const half = size / 2;
    const gradient = context.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, "rgba(" + rgb + ", 0.95)");
    gradient.addColorStop(0.35, "rgba(" + rgb + ", 0.5)");
    gradient.addColorStop(1, "rgba(" + rgb + ", 0)");
    context.fillStyle = gradient;
    context.beginPath();
    context.ellipse(half, half, half, half * 0.42, 0, 0, TAU);
    context.fill();
    context.fillStyle = "rgba(" + rgb + ", 0.9)";
    context.beginPath();
    for (let index = 0; index < 8; index += 1) {
      const angle = (index / 8) * TAU;
      const radius = index % 2 === 0 ? half : half * 0.22;
      const x = half + Math.cos(angle) * radius;
      const y = half + Math.sin(angle) * radius * 0.6;
      if (index === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
    context.fill();
    return buffer;
  }

  /**
   * Soft vertical waterfall streak: a bright core that fades at both ends,
   * baked once and drawn repeatedly with a sliding offset.
   */
  function makeStreakSprite(rgb, width, height) {
    const buffer = makeCanvas(width, height);
    const context = buffer.getContext("2d");
    const gradient = context.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, "rgba(" + rgb + ", 0)");
    gradient.addColorStop(0.28, "rgba(" + rgb + ", 0.8)");
    gradient.addColorStop(0.68, "rgba(" + rgb + ", 0.55)");
    gradient.addColorStop(1, "rgba(" + rgb + ", 0)");
    context.fillStyle = gradient;
    context.beginPath();
    context.ellipse(width / 2, height / 2, width / 2, height / 2, 0, 0, TAU);
    context.fill();
    return buffer;
  }

  /**
   * Tyndall light shaft for 「森社」: a tall soft cone whose bright end sits
   * at the top (where the sun breaks through the canopy) and fades downward.
   */
  function makeRaySprite(rgb, width, height, alpha) {
    const buffer = makeCanvas(width, height);
    const context = buffer.getContext("2d");
    const gradient = context.createLinearGradient(width / 2, 0, width / 2, height);
    gradient.addColorStop(0, "rgba(" + rgb + ", " + alpha + ")");
    gradient.addColorStop(0.35, "rgba(" + rgb + ", " + alpha * 0.55 + ")");
    gradient.addColorStop(1, "rgba(" + rgb + ", 0)");
    context.fillStyle = gradient;
    context.beginPath();
    context.moveTo(width * 0.32, 0);
    context.lineTo(width * 0.68, 0);
    context.lineTo(width, height);
    context.lineTo(0, height);
    context.closePath();
    context.fill();
    return buffer;
  }

  /* ------------------------------------------------------------------ */
  /* Scene state builders                                                */
  /* ------------------------------------------------------------------ */

  function buildHills(width, height) {
    const rand = mulberry32(0x0a91e5);
    const count = Math.round(clamp(width * height * 0.000024, 16, 32));
    const petals = [];
    for (let index = 0; index < count; index += 1) {
      const depth = rand();
      petals.push({
        x: rand() * width,
        y: rand() * height,
        depth,
        size: 7 + depth * 13,
        speed: 16 + depth * 30 + rand() * 8,
        drift: 12 + depth * 22,
        sway: 6 + depth * 16,
        swaySpeed: 0.6 + rand() * 0.9,
        phase: rand() * TAU,
        spin: (rand() - 0.5) * 2.6,
        angle: rand() * TAU,
        alpha: 0.5 + depth * 0.45
      });
    }
    const glints = [];
    for (let index = 0; index < 4; index += 1) {
      glints.push({
        x: 0.1 + rand() * 0.8,
        y: 0.1 + rand() * 0.6,
        size: 0.28 + rand() * 0.26,
        phase: rand() * TAU,
        speed: 0.18 + rand() * 0.16
      });
    }
    return {
      petals,
      glints,
      sprites: [
        makePetalSprite("#fff3f8", "#ffc9df", "#f39cc4"),
        makePetalSprite("#ffe3ef", "#ffb3d0", "#e47aac"),
        makePetalSprite("#fff8fb", "#ffd6e8", "#f7aecb")
      ],
      glow: makeGlowSprite("255, 228, 156", 128)
    };
  }

  function buildCoast(width, height) {
    const rand = mulberry32(0x0c0a57);
    const sparkles = [];
    const sparkleCount = Math.round(clamp(width * 0.065, 26, 64));
    // The sunset path on the sea is centred around 62% across.
    for (let index = 0; index < sparkleCount; index += 1) {
      const along = rand();
      const spread = (1 - along * 0.55) * 0.22;
      const x = clamp(0.62 + (rand() - 0.5) * spread, 0.2, 0.95);
      const y = 0.49 + along * 0.085;
      sparkles.push({
        x: x * width,
        y: y * height,
        length: 4 + rand() * 12 * (1 - along * 0.4),
        thickness: 1 + rand() * 1.6,
        phase: rand() * TAU,
        speed: 1.1 + rand() * 1.9,
        alpha: 0.35 + rand() * 0.55
      });
    }
    const gulls = [];
    const gullCount = 4;
    for (let index = 0; index < gullCount; index += 1) {
      gulls.push({
        progress: rand(),
        y: (0.17 + rand() * 0.23) * height,
        speed: (0.011 + rand() * 0.012) * (index % 2 === 0 ? 1 : -1),
        size: 14 + rand() * 16,
        bob: 4 + rand() * 6,
        bobSpeed: 0.6 + rand() * 0.7,
        phase: rand() * TAU,
        flap: 2.4 + rand() * 1.8
      });
    }
    const afterglow = [
      { x: 0.6, y: 0.44, rx: 0.36, ry: 0.2, phase: 0, speed: 0.36, alpha: 0.3 },
      { x: 0.5, y: 0.3, rx: 0.44, ry: 0.24, phase: 2.1, speed: 0.26, alpha: 0.16 }
    ];
    return {
      sparkles,
      gulls,
      afterglow,
      gullSprites: [
        makeGullSprite("rgba(255, 250, 246, 0.95)", "rgba(255, 250, 246, 0.95)"),
        makeGullSprite("rgba(255, 226, 232, 0.9)", "rgba(255, 226, 232, 0.9)")
      ],
      glow: makeGlowSprite("255, 176, 120", 160)
    };
  }

  function buildNight(width, height) {
    const rand = mulberry32(0x0a1717);
    const stars = [];
    const starCount = Math.round(clamp(width * 0.055, 22, 52));
    for (let index = 0; index < starCount; index += 1) {
      stars.push({
        x: rand() * width,
        y: rand() * height * 0.46,
        size: 0.7 + Math.pow(rand(), 2) * 1.6,
        phase: rand() * TAU,
        speed: 0.7 + rand() * 2.1,
        alpha: 0.45 + rand() * 0.5
      });
    }
    const fireflies = [];
    const fireflyCount = Math.round(clamp(width * 0.028, 12, 24));
    for (let index = 0; index < fireflyCount; index += 1) {
      const land = rand() < 0.55;
      fireflies.push({
        x: (land ? 0.04 + rand() * 0.24 : 0.52 + rand() * 0.46) * width,
        y: (land ? 0.5 + rand() * 0.42 : 0.36 + rand() * 0.56) * height,
        radius: 6 + rand() * 12,
        speed: 0.25 + rand() * 0.4,
        phase: rand() * TAU,
        size: 0.6 + rand() * 0.5,
        alpha: 0.45 + rand() * 0.45
      });
    }
    const shimmer = [];
    const shimmerCount = Math.round(clamp(width * 0.045, 20, 44));
    for (let index = 0; index < shimmerCount; index += 1) {
      const y = 0.58 + rand() * 0.26;
      const half = 0.16 + (y - 0.58) * 0.9;
      shimmer.push({
        x: (0.48 + (rand() - 0.5) * half * 2) * width,
        y: y * height,
        length: 3 + rand() * 10,
        thickness: 0.8 + rand() * 1.2,
        phase: rand() * TAU,
        speed: 0.7 + rand() * 1.5,
        alpha: 0.25 + rand() * 0.4
      });
    }
    const meteors = [
      { x: 0.18, y: 0.04, angle: 0.62, length: 180, speed: 520, start: 2.2, period: 11.5 },
      { x: 0.5, y: 0.02, angle: 0.55, length: 140, speed: 460, start: 7.4, period: 14 }
    ];
    return {
      stars,
      fireflies,
      shimmer,
      meteors,
      glow: makeGlowSprite("236, 255, 168", 64),
      starGlow: makeGlowSprite("208, 226, 255", 32)
    };
  }

  /**
   * 「玉兰庭」: a Suzhou courtyard seen from below. Layout references (in
   * viewport fractions, taken from the 1920×1080 artwork):
   *   - dark eave frame across the very top (0–17%),
   *   - teal sky opening behind the canopy, open sky mid-frame (~40–55%),
   *   - low dark roof ridge (~81–85%) above a sunlit white wall (86–100%),
   *     where the tree casts dappled shadows and bright sun patches.
   * The canvas sits above the image and its veil, so every overlay below is
   * kept low-alpha and soft enough to read as light, never as a sticker.
   */
  function buildMagnolia(width, height) {
    const rand = mulberry32(0x3d1a9e);
    // A sparse flurry of petals: about 10 on a laptop, capped at 16.
    const count = Math.round(clamp(width * height * 0.000011, 9, 16));
    const petals = [];
    for (let index = 0; index < count; index += 1) {
      const depth = rand();
      petals.push({
        // They fall out of the canopy and drift diagonally with the breeze.
        x: (0.12 + rand() * 0.76) * width,
        y: (0.2 + rand() * 0.68) * height,
        depth,
        size: 11 + depth * 18,
        speed: 10 + depth * 18 + rand() * 6,
        drift: 5 + depth * 11,
        sway: 12 + depth * 24,
        swaySpeed: 0.45 + rand() * 0.65,
        phase: rand() * TAU,
        spin: (rand() - 0.5) * 1.8,
        angle: rand() * TAU,
        alpha: 0.5 + depth * 0.36,
        // A few petals catch the light; they stay bright for a second as
        // they pass the low sun before settling back into the shade.
        glint: index % 4 === 0 ? 0.3 + rand() * 0.45 : 0
      });
    }
    // Breeze zones along the canopy: each is a softly lit (or shaded) patch
    // that sways a few pixels on its own slow cycle, reading as boughs and
    // blossoms stirring in the wind.
    const breeze = [];
    const boughCount = 5;
    for (let index = 0; index < boughCount; index += 1) {
      breeze.push({
        x: (0.08 + index * 0.21 + rand() * 0.06) * width,
        y: (0.24 + rand() * 0.4) * height,
        size: (0.22 + rand() * 0.16) * Math.min(width, height) * 1.5,
        tone: index % 2 === 0 ? "rose" : "shade",
        swayX: 5 + rand() * 6,
        swayY: 3 + rand() * 4,
        phase: rand() * TAU,
        speed: 0.42 + rand() * 0.3,
        alpha: 0.15 + rand() * 0.09
      });
    }
    // Sun patches on the white wall: warm light pools that slide slowly and
    // breathe, while cool shadow leaves between them lean the other way.
    const patches = [];
    const patchRand = mulberry32(0xc0ffee);
    const wallPatchCount = 5;
    for (let index = 0; index < wallPatchCount; index += 1) {
      const along = (index + 0.5) / wallPatchCount;
      patches.push({
        x: (0.08 + along * 0.84 + (patchRand() - 0.5) * 0.09) * width,
        y: (0.9 + patchRand() * 0.06) * height,
        size: (0.2 + patchRand() * 0.16) * width,
        swayX: 14 + patchRand() * 16,
        swayY: 2 + patchRand() * 3,
        phase: patchRand() * TAU,
        speed: 0.16 + patchRand() * 0.14,
        alpha: 0.14 + patchRand() * 0.1,
        tone: "sun"
      });
    }
    const shadeCount = 3;
    for (let index = 0; index < shadeCount; index += 1) {
      patches.push({
        x: (0.18 + index * 0.32 + (patchRand() - 0.5) * 0.1) * width,
        y: (0.9 + patchRand() * 0.07) * height,
        size: (0.14 + patchRand() * 0.1) * width,
        swayX: 9 + patchRand() * 10,
        swayY: 1 + patchRand() * 2,
        phase: patchRand() * TAU,
        speed: 0.2 + patchRand() * 0.14,
        alpha: 0.08 + patchRand() * 0.06,
        tone: "shade"
      });
    }
    // Breathing light in the sky opening behind the canopy.
    const halos = [
      { x: 0.52, y: 0.36, size: 0.8, phase: 0, speed: 0.3, alpha: 0.1, sprite: "sky" },
      { x: 0.36, y: 0.46, size: 0.42, phase: 2.2, speed: 0.42, alpha: 0.12, sprite: "warm" }
    ];
    return {
      petals,
      breeze,
      patches,
      halos,
      sprites: [
        makeMagnoliaPetal("#fffafc", "#ffe6f0", "#f4b3cd", "rgba(255, 255, 255, 0.6)"),
        makeMagnoliaPetal("#fff3f8", "#ffd2e2", "#eb9dc0", "rgba(255, 232, 240, 0.55)"),
        makeMagnoliaPetal("#ffeef5", "#ffc4d9", "#e58ab4", "rgba(255, 222, 234, 0.5)")
      ],
      patchLight: makePatchSprite("255, 246, 228", 192),
      patchCool: makePatchSprite("94, 68, 74", 192, 0.95),
      bloom: makeGlowSprite("255, 212, 228", 128),
      shadeGlow: makeGlowSprite("40, 32, 48", 96),
      skyGlow: makeGlowSprite("214, 246, 252", 192),
      warmGlow: makeGlowSprite("255, 232, 214", 160)
    };
  }

  /**
   * 「云屿」: sky islands above a sea of clouds (1920×1080 artwork):
   *   - big cloud bank across the lower third (60–100%), waterfall streams
   *     falling from the left island (~22%), centre (~45%) and right (~76%),
   *   - bright sun low in the right-centre sky (~70% x, 48% y),
   *   - birds flying around 35–45% x, 30–40% y, an airship near 60–70% x.
   * Layers: breathing sun halo, horizontally drifting cloud bands, waterfall
   * streaks sliding down, birds sweeping across. The slow camera drift is the
   * shared CSS `anime-drift` on `.scene`.
   */
  function buildSky(width, height) {
    const rand = mulberry32(0x5c1e7a);
    // Breathing sun halo.
    const halos = [
      { x: 0.7, y: 0.47, size: 0.86, phase: 0, speed: 0.34, alpha: 0.2, sprite: "sun" },
      { x: 0.56, y: 0.62, size: 0.5, phase: 2.4, speed: 0.45, alpha: 0.1, sprite: "warm" }
    ];
    // Wide soft cloud bands sliding sideways at different speeds.
    const clouds = [];
    const bandCount = 7;
    for (let index = 0; index < bandCount; index += 1) {
      clouds.push({
        x: rand() * width,
        y: (0.42 + rand() * 0.34) * height,
        size: (0.34 + rand() * 0.3) * width,
        speed: (8 + rand() * 14) * (index % 3 === 0 ? -1 : 1),
        phase: rand() * TAU,
        alpha: 0.1 + rand() * 0.08,
        sprite: index % 2 === 0 ? "cloudWarm" : "cloudCool"
      });
    }
    // Waterfall streams: curtain of vertical streaks with light sliding down.
    const waterfalls = [
      { x: 0.225, y0: 0.36, y1: 0.66, width: 0.03, count: 7 },
      { x: 0.452, y0: 0.56, y1: 0.72, width: 0.022, count: 5 },
      { x: 0.762, y0: 0.66, y1: 0.8, width: 0.026, count: 6 }
    ];
    const streaks = [];
    for (const fall of waterfalls) {
      for (let index = 0; index < fall.count; index += 1) {
        const across = (index + 0.5) / fall.count - 0.5;
        streaks.push({
          x: (fall.x + across * fall.width) * width,
          y0: fall.y0 * height,
          y1: fall.y1 * height,
          travel: (fall.y1 - fall.y0) * height,
          phase: rand() * TAU,
          speed: 0.5 + rand() * 0.35,
          width: (fall.width * width) / fall.count * (1.3 + rand() * 0.6),
          alpha: 0.3 + rand() * 0.25
        });
      }
    }
    // Birds: small dark silhouettes sweeping across the sky in loose groups.
    const birds = [];
    const birdCount = 9;
    for (let index = 0; index < birdCount; index += 1) {
      birds.push({
        progress: rand(),
        y: (0.26 + rand() * 0.16) * height,
        speed: (0.014 + rand() * 0.012) * (index % 3 === 0 ? 1 : -1),
        size: 10 + rand() * 8,
        bob: 3 + rand() * 4,
        bobSpeed: 0.7 + rand() * 0.7,
        phase: rand() * TAU,
        flap: 2.6 + rand() * 2
      });
    }
    return {
      halos,
      clouds,
      streaks,
      birds,
      sunGlow: makeGlowSprite("255, 232, 170", 192),
      warmGlow: makeGlowSprite("255, 196, 214", 160),
      cloudWarm: makePatchSprite("255, 214, 226", 256, 0.85),
      cloudCool: makePatchSprite("176, 186, 255", 256, 0.8),
      streakSprite: makeStreakSprite("236, 248, 255", 16, 96),
      birdSprites: [
        makeGullSprite("rgba(70, 56, 92, 0.9)", "rgba(70, 56, 92, 0.9)"),
        makeGullSprite("rgba(96, 74, 112, 0.82)", "rgba(96, 74, 112, 0.82)")
      ]
    };
  }

  /**
   * 「江南」: water town morning (1920×1080 artwork):
   *   - canal water fills the bottom ~25% (y 0.74–1.0), warm sun reflection
   *     around x 0.5,
   *   - willow branches hang from the upper-left (x 0.1–0.3, y 0.15–0.6),
   *   - peach blossoms frame the top-left and right edge,
   *   - mist layers sit across the middle distance (y 0.4–0.7).
   * Layers: flowing mist bands, water glints on the canal, willow light and
   * shade swaying, peach petals drifting down.
   */
  function buildJiangnan(width, height) {
    const rand = mulberry32(0x7a1e2c);
    // Flowing mist: soft horizontal patches at three depths, drifting apart.
    const mist = [];
    for (let index = 0; index < 6; index += 1) {
      const near = index < 3;
      mist.push({
        x: rand() * width,
        y: (near ? 0.48 + rand() * 0.16 : 0.38 + rand() * 0.14) * height,
        size: (0.36 + rand() * 0.3) * width,
        speed: (5 + rand() * 9) * (index % 2 === 0 ? 1 : -1),
        phase: rand() * TAU,
        alpha: near ? 0.16 + rand() * 0.08 : 0.1 + rand() * 0.06
      });
    }
    // Water glints: short horizontal sparkles on the canal surface.
    const glints = [];
    const glintCount = Math.round(clamp(width * 0.06, 26, 54));
    for (let index = 0; index < glintCount; index += 1) {
      const y = 0.73 + rand() * 0.25;
      const spread = 0.18 + (y - 0.73) * 0.9;
      glints.push({
        x: clamp(0.5 + (rand() - 0.5) * spread * 2, 0.08, 0.92) * width,
        y: y * height,
        length: 6 + rand() * 14,
        thickness: 0.8 + rand() * 1.3,
        phase: rand() * TAU,
        speed: 0.8 + rand() * 1.4,
        alpha: 0.3 + rand() * 0.45
      });
    }
    // Willow light / shade zones swaying over the hanging branches.
    const willows = [];
    for (let index = 0; index < 5; index += 1) {
      willows.push({
        x: (0.08 + index * 0.06 + rand() * 0.04) * width,
        y: (0.16 + rand() * 0.34) * height,
        size: (0.16 + rand() * 0.1) * Math.min(width, height) * 1.6,
        swayX: 8 + rand() * 8,
        swayY: 3 + rand() * 3,
        phase: rand() * TAU,
        speed: 0.5 + rand() * 0.35,
        alpha: 0.1 + rand() * 0.07,
        tone: index % 2 === 0 ? "leaf" : "shade"
      });
    }
    // Peach blossom petals: sparse, drifting from the canopy at the top.
    const petals = [];
    const petalCount = Math.round(clamp(width * height * 0.000014, 12, 22));
    for (let index = 0; index < petalCount; index += 1) {
      const depth = rand();
      petals.push({
        x: (0.05 + rand() * 0.9) * width,
        y: (0.1 + rand() * 0.78) * height,
        depth,
        size: 8 + depth * 13,
        speed: 10 + depth * 18 + rand() * 6,
        drift: 6 + depth * 12,
        sway: 10 + depth * 20,
        swaySpeed: 0.5 + rand() * 0.7,
        phase: rand() * TAU,
        spin: (rand() - 0.5) * 2,
        angle: rand() * TAU,
        alpha: 0.5 + depth * 0.4
      });
    }
    // Soft sun glow on the water below the bridge.
    const halos = [
      { x: 0.56, y: 0.86, size: 0.5, phase: 0, speed: 0.3, alpha: 0.12, sprite: "sun" },
      { x: 0.78, y: 0.42, size: 0.46, phase: 1.7, speed: 0.4, alpha: 0.1, sprite: "warm" }
    ];
    return {
      mist,
      glints,
      willows,
      petals,
      halos,
      sunGlow: makeGlowSprite("255, 226, 176", 160),
      warmGlow: makeGlowSprite("255, 200, 206", 160),
      mistSprite: makePatchSprite("236, 244, 250", 256, 0.92),
      swingLight: makeGlowSprite("214, 240, 176", 128),
      swingShade: makeGlowSprite("70, 96, 82", 96),
      blossomSprites: [
        makeBlossomPetal("#fff2f6", "#ffc4d8", "#ffd7e4"),
        makeBlossomPetal("#ffe9f1", "#ffb0cc", "#ffc6da"),
        makeBlossomPetal("#fff7fa", "#ffd0e0", "#ffe2ec")
      ]
    };
  }

  /**
   * 「雪宫」: the Forbidden City in snow at night (1920×1080 artwork):
   *   - snow over the whole frame, near flakes large and soft, far ones tiny,
   *   - red lanterns and warm lit windows along the wall and bridge,
   *   - plum blossom branches in the upper-left and lower-left corners.
   * Layers: snow with depth (two sprite sizes), breathing/flickering lantern
   * glow (warm eyes at the artwork's lantern positions), occasional plum
   * petals drifting down.
   */
  function buildPalace(width, height) {
    const rand = mulberry32(0x9a0f1e);
    // Snow: many small far flakes + fewer big near flakes. They wrap
    // vertically inside the viewport so depth reads at a glance.
    const snow = [];
    const snowCount = Math.round(clamp(width * 0.12, 56, 120));
    for (let index = 0; index < snowCount; index += 1) {
      const depth = rand();
      snow.push({
        x: rand() * width,
        y: rand() * height,
        depth,
        size: 1.6 + depth * 4.6,
        speed: 18 + depth * 46 + rand() * 10,
        drift: 8 + depth * 16,
        sway: 6 + depth * 14,
        swaySpeed: 0.5 + rand() * 0.8,
        phase: rand() * TAU,
        alpha: 0.35 + depth * 0.5
      });
    }
    // Lantern glow: warm eyes placed along the wall, bridge and gate. Each
    // breathes on its own slow cycle with a quick flicker at the peak.
    const lanterns = [
      { x: 0.58, y: 0.63, size: 0.16, phase: 0.2, speed: 0.55, alpha: 0.5 },
      { x: 0.645, y: 0.62, size: 0.2, phase: 1.4, speed: 0.48, alpha: 0.55 },
      { x: 0.71, y: 0.64, size: 0.15, phase: 2.6, speed: 0.6, alpha: 0.46 },
      { x: 0.775, y: 0.64, size: 0.17, phase: 0.9, speed: 0.52, alpha: 0.5 },
      { x: 0.935, y: 0.58, size: 0.14, phase: 3.1, speed: 0.44, alpha: 0.42 },
      { x: 0.965, y: 0.66, size: 0.13, phase: 1.8, speed: 0.58, alpha: 0.4 },
      { x: 0.27, y: 0.66, size: 0.12, phase: 2.2, speed: 0.5, alpha: 0.36 },
      { x: 0.4, y: 0.67, size: 0.12, phase: 0.6, speed: 0.47, alpha: 0.34 }
    ];
    // Occasional plum petals (a handful, not a flurry).
    const petals = [];
    const petalCount = 7;
    for (let index = 0; index < petalCount; index += 1) {
      const depth = rand();
      petals.push({
        x: (0.1 + rand() * 0.8) * width,
        y: (0.12 + rand() * 0.7) * height,
        depth,
        size: 9 + depth * 12,
        speed: 9 + depth * 16 + rand() * 5,
        drift: 5 + depth * 10,
        sway: 10 + depth * 18,
        swaySpeed: 0.45 + rand() * 0.6,
        phase: rand() * TAU,
        spin: (rand() - 0.5) * 1.8,
        angle: rand() * TAU,
        alpha: 0.45 + depth * 0.35,
        rest: 0.6 + rand() * 0.9
      });
    }
    // Cool moon halo + red wall ambient glow.
    const halos = [
      { x: 0.78, y: 0.1, size: 0.4, phase: 0, speed: 0.28, alpha: 0.12, sprite: "moon" },
      { x: 0.62, y: 0.68, size: 0.62, phase: 2.1, speed: 0.36, alpha: 0.12, sprite: "warm" }
    ];
    return {
      snow,
      lanterns,
      petals,
      halos,
      snowSprites: [
        makeGlowSprite("244, 250, 255", 32),
        makeGlowSprite("255, 214, 226", 32)
      ],
      lanternWarm: makeGlowSprite("255, 174, 112", 128),
      lanternCore: makeGlowSprite("255, 236, 196", 64),
      moonGlow: makeGlowSprite("190, 210, 255", 160),
      warmGlow: makeGlowSprite("255, 170, 120", 192),
      petalSprites: [
        makePetalSprite("#ffe4ec", "#ff9fbc", "#e86b93"),
        makePetalSprite("#fff0f4", "#ffb4c8", "#ee7fa2"),
        makePetalSprite("#ffdbe6", "#ff92b3", "#dd5f88")
      ]
    };
  }

  /**
   * 「森林神社」: shrine forest (1920×1080 artwork):
   *   - sun breaking through the canopy around x 0.32, y 0.08, shafts falling
   *     down-right to ~x 0.5–0.6, y 0.55,
   *   - giant tree trunk centre-right, torii gate left (~0.2), stream below,
   *   - leaf canopy across the top 30%, stone lanterns along the path.
   * Layers: slowly swinging Tyndall shafts, drifting dust motes and fireflies,
   * twinkling leaf light patches, near leaves swaying.
   */
  function buildShrine(width, height) {
    const rand = mulberry32(0x4b0f35);
    // Tyndall shafts fan out from the sun spot at the top-left centre.
    const rays = [];
    const rayCount = 7;
    for (let index = 0; index < rayCount; index += 1) {
      const t = rayCount === 1 ? 0.5 : index / (rayCount - 1);
      rays.push({
        x: (0.25 + t * 0.34) * width,
        y: (0.04 + t * 0.06) * height,
        length: (0.52 + rand() * 0.16) * Math.min(width, height),
        width: (0.06 + rand() * 0.05) * width,
        angle: -0.62 + t * 0.86 + (rand() - 0.5) * 0.1,
        sway: 0.05 + rand() * 0.05,
        swaySpeed: 0.2 + rand() * 0.18,
        phase: rand() * TAU,
        alpha: 0.12 + rand() * 0.1
      });
    }
    // Dust motes / fireflies drifting through the shafts and around the trunk.
    const motes = [];
    const moteCount = Math.round(clamp(width * 0.055, 26, 56));
    for (let index = 0; index < moteCount; index += 1) {
      motes.push({
        x: (index < moteCount * 0.55 ? 0.12 + rand() * 0.5 : 0.35 + rand() * 0.6) * width,
        y: (0.12 + rand() * 0.72) * height,
        radius: 18 + rand() * 34,
        speed: 0.18 + rand() * 0.3,
        phase: rand() * TAU,
        size: 10 + rand() * 14,
        alpha: 0.3 + rand() * 0.4,
        warm: rand() < 0.45
      });
    }
    // Leaf light patches: bright twinkles where sunlight slips through leaves.
    const leaves = [];
    const leafCount = Math.round(clamp(width * 0.04, 18, 40));
    for (let index = 0; index < leafCount; index += 1) {
      leaves.push({
        x: rand() * width,
        y: rand() * height * 0.46,
        size: 3 + rand() * 4,
        phase: rand() * TAU,
        speed: 0.7 + rand() * 1.6,
        alpha: 0.4 + rand() * 0.45
      });
    }
    // Near canopy leaves: dark soft silhouettes swaying at the top corners.
    const boughs = [];
    for (let index = 0; index < 6; index += 1) {
      boughs.push({
        x: (index < 3 ? 0.04 + index * 0.16 : 0.62 + (index - 3) * 0.14) * width,
        y: (0.02 + rand() * 0.12) * height,
        size: (0.16 + rand() * 0.12) * Math.min(width, height) * 1.4,
        swayX: 7 + rand() * 8,
        swayY: 3 + rand() * 4,
        phase: rand() * TAU,
        speed: 0.35 + rand() * 0.3,
        alpha: 0.16 + rand() * 0.1
      });
    }
    // Sun burst + a warm spring glow near the torii gate.
    const halos = [
      { x: 0.32, y: 0.1, size: 0.72, phase: 0, speed: 0.32, alpha: 0.2, sprite: "sun" },
      { x: 0.54, y: 0.42, size: 0.5, phase: 2.0, speed: 0.42, alpha: 0.1, sprite: "green" }
    ];
    return {
      rays,
      motes,
      leaves,
      boughs,
      halos,
      sunGlow: makeGlowSprite("255, 246, 190", 192),
      greenGlow: makeGlowSprite("164, 236, 172", 160),
      dustGlow: makeGlowSprite("255, 248, 214", 64),
      fireGlow: makeGlowSprite("240, 255, 176", 64),
      spark: makeSparkSprite("255, 248, 196", 24),
      rayLight: makeRaySprite("255, 244, 196", 96, 256, 0.72),
      rayWarm: makeRaySprite("232, 250, 190", 96, 256, 0.6),
      leafShade: makeGlowSprite("10, 28, 18", 128)
    };
  }

  /* ------------------------------------------------------------------ */
  /* Drawers                                                             */
  /* ------------------------------------------------------------------ */

  function drawHills(context, width, height, time, state, motion) {
    // Warm light from the setting sun in the upper right, breathing slowly.
    for (const glint of state.glints) {
      const pulse = 0.5 + 0.5 * Math.sin(time * glint.speed + glint.phase);
      const size = Math.min(width, height) * glint.size;
      context.globalAlpha = 0.1 + pulse * 0.12;
      context.drawImage(
        state.glow,
        glint.x * width - size / 2 + Math.sin(time * 0.06 + glint.phase) * 18,
        glint.y * height - size / 2,
        size,
        size
      );
    }
    context.globalAlpha = 1;
    for (const petal of state.petals) {
      if (motion) {
        petal.y += petal.speed * (1 / 30);
        petal.x += petal.drift * (1 / 30);
        petal.angle += petal.spin * (1 / 30);
      }
      const margin = 40;
      if (petal.y > height + margin) {
        petal.y = -margin;
        petal.x = -margin + ((petal.x + width * 0.7) % (width + margin * 2));
      }
      if (petal.x > width + margin) petal.x = -margin;
      const sway = Math.sin(time * petal.swaySpeed + petal.phase) * petal.sway;
      const drawSize = petal.size * (0.45 + Math.abs(Math.cos(time * petal.spin + petal.phase)) * 0.55);
      context.save();
      context.translate(petal.x + sway, petal.y);
      context.rotate(petal.angle);
      context.scale(1, drawSize / petal.size);
      context.globalAlpha = petal.alpha;
      context.drawImage(
        state.sprites[Math.floor(petal.phase * 100) % state.sprites.length],
        -petal.size / 2,
        -petal.size / 2,
        petal.size,
        petal.size
      );
      context.restore();
    }
    context.globalAlpha = 1;
  }

  function drawCoast(context, width, height, time, state, motion) {
    // Breathing sunset halo.
    for (const halo of state.afterglow) {
      const breath = 0.5 + 0.5 * Math.sin(time * halo.speed + halo.phase);
      const size = Math.min(width, height) * (0.9 + breath * 0.4);
      context.globalAlpha = halo.alpha * (0.55 + breath * 0.6);
      context.drawImage(
        state.glow,
        halo.x * width - size / 2,
        halo.y * height - size * (halo.ry / halo.rx) / 2,
        size,
        size * (halo.ry / halo.rx)
      );
    }
    context.globalAlpha = 1;
    // Sea glitter along the sunset path.
    context.lineCap = "round";
    for (const sparkle of state.sparkles) {
      const wave = Math.sin(time * sparkle.speed + sparkle.phase);
      const alpha = sparkle.alpha * (0.25 + 0.75 * Math.max(0, wave));
      if (alpha < 0.03) continue;
      context.globalAlpha = alpha;
      context.fillStyle = "rgba(255, 226, 190, 0.95)";
      const shift = Math.sin(time * 0.5 + sparkle.phase) * 3;
      context.fillRect(
        sparkle.x + shift - sparkle.length / 2,
        sparkle.y,
        sparkle.length,
        sparkle.thickness
      );
    }
    context.globalAlpha = 1;
    // Gulls gliding across the sky.
    for (const gull of state.gulls) {
      if (motion) {
        gull.progress = ((gull.progress + gull.speed * (1 / 30)) % 1 + 1) % 1;
      }
      const x = gull.progress * width;
      const y = gull.y + Math.sin(time * gull.bobSpeed + gull.phase) * gull.bob;
      const flap = Math.sin(time * gull.flap + gull.phase);
      const flip = gull.speed < 0 ? -1 : 1;
      context.save();
      context.translate(x, y);
      context.scale(flip, 1 + flap * 0.12);
      context.globalAlpha = 0.78;
      context.drawImage(
        state.gullSprites[Math.floor(gull.phase * 10) % state.gullSprites.length],
        -gull.size / 2,
        -gull.size / 3,
        gull.size,
        (gull.size * 2) / 3
      );
      context.restore();
    }
    context.globalAlpha = 1;
  }

  function drawNight(context, width, height, time, state, motion, dt) {
    // Twinkling stars in the upper sky.
    for (const star of state.stars) {
      const twinkle = 0.5 + 0.5 * Math.sin(time * star.speed + star.phase);
      const alpha = star.alpha * (0.35 + 0.65 * twinkle);
      context.globalAlpha = alpha;
      context.fillStyle = "rgba(236, 244, 255, 0.95)";
      context.beginPath();
      context.arc(star.x, star.y, star.size, 0, TAU);
      context.fill();
      if (twinkle > 0.85) {
        context.globalAlpha = (twinkle - 0.85) * 2.4 * star.alpha;
        context.drawImage(state.starGlow, star.x - 6, star.y - 6, 12, 12);
      }
    }
    context.globalAlpha = 1;
    // Lake shimmer below the treeline.
    context.lineCap = "round";
    for (const glint of state.shimmer) {
      const wave = Math.sin(time * glint.speed + glint.phase);
      context.globalAlpha = glint.alpha * (0.2 + 0.8 * Math.max(0, wave));
      context.fillStyle = "rgba(150, 220, 255, 0.9)";
      context.fillRect(glint.x - glint.length / 2, glint.y, glint.length, glint.thickness);
    }
    context.globalAlpha = 1;
    // Fireflies wandering near the shore.
    for (const fly of state.fireflies) {
      const wanderX = Math.sin(time * fly.speed + fly.phase) * fly.radius;
      const wanderY = Math.cos(time * fly.speed * 0.7 + fly.phase * 1.3) * fly.radius;
      const blink = 0.5 + 0.5 * Math.sin(time * 2.2 + fly.phase * 3);
      const size = 26 * fly.size;
      context.globalAlpha = fly.alpha * (0.35 + 0.65 * blink);
      context.drawImage(
        state.glow,
        fly.x + wanderX - size / 2,
        fly.y + wanderY - size / 2,
        size,
        size
      );
    }
    context.globalAlpha = 1;
    // Occasional meteor streaks.
    for (const meteor of state.meteors) {
      if (!motion) continue;
      const cycle = (time - meteor.start) % meteor.period;
      if (cycle < 0 || cycle > 1.5) continue;
      const life = cycle / 1.5;
      const travel = cycle * meteor.speed;
      const x0 = meteor.x * width + Math.cos(meteor.angle) * travel;
      const y0 = meteor.y * height + Math.sin(meteor.angle) * travel;
      const alpha = Math.sin(Math.PI * life) * 0.9;
      const tail = meteor.length * Math.min(1, cycle * 1.6);
      const tx = x0 - Math.cos(meteor.angle) * tail;
      const ty = y0 - Math.sin(meteor.angle) * tail;
      const gradient = context.createLinearGradient(x0, y0, tx, ty);
      gradient.addColorStop(0, "rgba(230, 244, 255, " + alpha + ")");
      gradient.addColorStop(1, "rgba(230, 244, 255, 0)");
      context.globalAlpha = 1;
      context.strokeStyle = gradient;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(x0, y0);
      context.lineTo(tx, ty);
      context.stroke();
      context.globalAlpha = alpha;
      context.drawImage(state.starGlow, x0 - 10, y0 - 10, 20, 20);
    }
    context.globalAlpha = 1;
  }

  /**
   * 「玉兰庭」 drawer, ordered back to front: sky halo, wall sun patches,
   * breeze through the canopy, then petals in front. The slow camera drift is
   * CSS (`anime-drift` on `.scene`), shared with the other anime presets.
   */
  function drawMagnolia(context, width, height, time, state, motion, dt) {
    // Sky halo breathing through the teal opening behind the canopy.
    for (const halo of state.halos) {
      const breath = 0.5 + 0.5 * Math.sin(time * halo.speed + halo.phase);
      const size = Math.max(width, height) * halo.size * (0.9 + breath * 0.18);
      const drift = Math.sin(time * 0.07 + halo.phase) * 14;
      context.globalAlpha = halo.alpha * (0.55 + breath * 0.6);
      context.drawImage(
        halo.sprite === "warm" ? state.warmGlow : state.skyGlow,
        halo.x * width + drift - size / 2,
        halo.y * height - size / 2,
        size,
        size
      );
    }
    context.globalAlpha = 1;
    // Sun patches and shadow leaves sliding across the white wall. Their
    // soft edges blend into the baked dapple, so they read as the tree's
    // shadow loosening in the breeze rather than as separate blobs.
    for (const patch of state.patches) {
      const sway = Math.sin(time * patch.speed + patch.phase);
      const breath = 0.5 + 0.5 * Math.sin(time * patch.speed * 0.62 + patch.phase * 1.7);
      const slide = Math.cos(time * patch.speed * 0.7 + patch.phase * 0.6);
      const lift = Math.sin(time * patch.speed * 0.5 + patch.phase * 2.1);
      const x = patch.x + (motion ? sway * patch.swayX + slide * patch.swayX * 0.45 : 0);
      const y = patch.y + (motion ? lift * patch.swayY : 0);
      const w = patch.size * (0.9 + breath * 0.2);
      const shade = patch.tone === "shade";
      context.globalAlpha = shade
        ? patch.alpha * (0.72 + breath * 0.42)
        : patch.alpha * (0.55 + breath * 0.6);
      context.drawImage(
        shade ? state.patchCool : state.patchLight,
        x - w / 2,
        y - w * 0.25,
        w,
        w * 0.5
      );
    }
    context.globalAlpha = 1;
    // Breeze: soft light and shade breathing over the boughs and blossoms.
    for (const zone of state.breeze) {
      const gust = motion
        ? Math.sin(time * zone.speed + zone.phase) * 0.7 +
          Math.sin(time * zone.speed * 2.3 + zone.phase * 1.4) * 0.3
        : 0;
      const x = zone.x + gust * zone.swayX;
      const y = zone.y + Math.cos(time * zone.speed * 0.8 + zone.phase) * zone.swayY;
      const breath = 0.5 + 0.5 * Math.sin(time * zone.speed + zone.phase * 0.7);
      context.globalAlpha = zone.alpha * (0.5 + breath * 0.6);
      context.drawImage(
        zone.tone === "shade" ? state.shadeGlow : state.bloom,
        x - zone.size / 2,
        y - zone.size / 2,
        zone.size,
        zone.size
      );
    }
    context.globalAlpha = 1;
    // Magnolia petals drifting down from the canopy.
    const step = Math.min(0.1, Math.max(0, dt || 0));
    for (const petal of state.petals) {
      if (motion) {
        petal.y += petal.speed * step;
        petal.x += petal.drift * step;
        petal.angle += petal.spin * step;
      }
      const margin = 36;
      if (petal.y > height + margin) {
        // Drift back into the canopy and re-enter from the top, rotated by a
        // deterministic amount so the loop never repeats the same tumble.
        petal.y = -margin;
        petal.x = (((petal.x + width * 0.7) % (width + margin * 2)) + margin) % (width + margin * 2) - margin;
        petal.angle = (petal.phase * 0.37) % TAU;
      }
      if (petal.x > width + margin) petal.x = -margin;
      const sway = Math.sin(time * petal.swaySpeed + petal.phase) * petal.sway;
      const flutter = Math.cos(time * petal.spin * 1.6 + petal.phase);
      const tilt = 0.2 + Math.abs(flutter) * 0.8;
      const glint = petal.glint
        ? petal.glint * Math.max(0, Math.sin(time * 0.6 + petal.phase * 2))
        : 0;
      context.save();
      context.translate(petal.x + sway, petal.y);
      context.rotate(petal.angle);
      context.scale(1, tilt);
      context.globalAlpha = Math.min(1, petal.alpha + glint * 0.4);
      context.drawImage(
        state.sprites[Math.floor(petal.phase * 100) % state.sprites.length],
        -petal.size / 2,
        -petal.size / 2,
        petal.size,
        petal.size
      );
      context.restore();
    }
    context.globalAlpha = 1;
  }

  /**
   * 「云屿」 drawer, back to front: breathing sun halo, cloud bands sliding
   * sideways, waterfall streaks sliding down, birds sweeping across. The
   * camera drift is the shared CSS `anime-drift` on `.scene`.
   */
  function drawSky(context, width, height, time, state, motion, dt) {
    const step = Math.min(0.1, Math.max(0, dt || 0));
    // Breathing sun halo.
    for (const halo of state.halos) {
      const breath = 0.5 + 0.5 * Math.sin(time * halo.speed + halo.phase);
      const size = Math.max(width, height) * halo.size * (0.9 + breath * 0.22);
      const drift = Math.sin(time * 0.06 + halo.phase) * 12;
      context.globalAlpha = halo.alpha * (0.5 + breath * 0.65);
      context.drawImage(
        halo.sprite === "warm" ? state.warmGlow : state.sunGlow,
        halo.x * width + drift - size / 2,
        halo.y * height - size / 2,
        size,
        size
      );
    }
    context.globalAlpha = 1;
    // Cloud bands sliding sideways, wrapping around the viewport.
    for (const cloud of state.clouds) {
      if (motion) {
        cloud.x += cloud.speed * step;
        if (cloud.x > width + cloud.size) cloud.x = -cloud.size;
        else if (cloud.x < -cloud.size) cloud.x = width + cloud.size;
      }
      const w = cloud.size * 1.4;
      const h = w * 0.5 * 0.62;
      const bob = Math.sin(time * 0.25 + cloud.phase) * 6;
      context.globalAlpha = cloud.alpha * (0.7 + 0.3 * Math.sin(time * 0.4 + cloud.phase));
      context.drawImage(
        cloud.sprite === "cloudWarm" ? state.cloudWarm : state.cloudCool,
        cloud.x - w / 2,
        cloud.y + bob - h / 2,
        w,
        h
      );
    }
    context.globalAlpha = 1;
    // Waterfall light streaks sliding down the three falls.
    for (const streak of state.streaks) {
      const travel = motion ? (time * streak.speed * streak.travel * 0.42 + streak.phase * 40) % (streak.travel * 1.4) : streak.phase * 40;
      const y = streak.y0 + travel;
      if (y > streak.y1) continue;
      const length = 18 + streak.travel * 0.22;
      context.globalAlpha = streak.alpha * (0.55 + 0.45 * Math.sin(time * 1.6 + streak.phase));
      context.drawImage(
        state.streakSprite,
        streak.x - streak.width / 2,
        y,
        streak.width,
        length
      );
    }
    context.globalAlpha = 1;
    // Birds sweeping across the sky in loose groups.
    for (const bird of state.birds) {
      if (motion) {
        bird.progress = ((bird.progress + bird.speed * step) % 1 + 1) % 1;
      }
      const x = bird.progress * width;
      const y = bird.y + Math.sin(time * bird.bobSpeed + bird.phase) * bird.bob;
      const flap = Math.sin(time * bird.flap + bird.phase);
      const flip = bird.speed < 0 ? -1 : 1;
      context.save();
      context.translate(x, y);
      context.scale(flip, 1 + flap * 0.14);
      context.globalAlpha = 0.72;
      context.drawImage(
        state.birdSprites[Math.floor(bird.phase * 10) % state.birdSprites.length],
        -bird.size / 2,
        -bird.size / 3,
        bird.size,
        (bird.size * 2) / 3
      );
      context.restore();
    }
    context.globalAlpha = 1;
  }

  /**
   * 「江南」 drawer, back to front: mist bands flowing sideways, canal water
   * glints, willow light/shade swaying over the hanging branches, peach
   * petals drifting down. Camera drift is the shared CSS `anime-drift`.
   */
  function drawJiangnan(context, width, height, time, state, motion, dt) {
    const step = Math.min(0.1, Math.max(0, dt || 0));
    // Soft sun halos over the water and the sky.
    for (const halo of state.halos) {
      const breath = 0.5 + 0.5 * Math.sin(time * halo.speed + halo.phase);
      const size = Math.max(width, height) * halo.size * (0.92 + breath * 0.2);
      context.globalAlpha = halo.alpha * (0.55 + breath * 0.6);
      context.drawImage(
        halo.sprite === "warm" ? state.warmGlow : state.sunGlow,
        halo.x * width - size / 2,
        halo.y * height - size / 2,
        size,
        size
      );
    }
    context.globalAlpha = 1;
    // Mist bands drifting across the middle distance.
    for (const band of state.mist) {
      if (motion) {
        band.x += band.speed * step;
        if (band.x > width + band.size) band.x = -band.size;
        else if (band.x < -band.size) band.x = width + band.size;
      }
      const w = band.size * 1.5;
      const h = w * 0.5 * 0.42;
      const bob = Math.sin(time * 0.16 + band.phase) * 8;
      context.globalAlpha = band.alpha * (0.75 + 0.25 * Math.sin(time * 0.3 + band.phase));
      context.drawImage(
        state.mistSprite,
        band.x - w / 2,
        band.y + bob - h / 2,
        w,
        h
      );
    }
    context.globalAlpha = 1;
    // Water glints on the canal.
    context.lineCap = "round";
    for (const glint of state.glints) {
      const wave = Math.sin(time * glint.speed + glint.phase);
      const alpha = glint.alpha * (0.15 + 0.85 * Math.max(0, wave));
      if (alpha < 0.04) continue;
      context.globalAlpha = alpha;
      context.fillStyle = "rgba(255, 238, 206, 0.95)";
      const shift = Math.sin(time * 0.6 + glint.phase) * 4;
      context.fillRect(glint.x + shift - glint.length / 2, glint.y, glint.length, glint.thickness);
    }
    context.globalAlpha = 1;
    // Willow branches: light and shadow zones swaying.
    for (const zone of state.willows) {
      const gust = motion
        ? Math.sin(time * zone.speed + zone.phase) * 0.7 +
          Math.sin(time * zone.speed * 2.1 + zone.phase * 1.3) * 0.3
        : 0;
      const x = zone.x + gust * zone.swayX;
      const y = zone.y + Math.cos(time * zone.speed * 0.8 + zone.phase) * zone.swayY;
      const breath = 0.5 + 0.5 * Math.sin(time * zone.speed + zone.phase * 0.7);
      context.globalAlpha = zone.alpha * (0.5 + breath * 0.6);
      context.drawImage(
        zone.tone === "shade" ? state.swingShade : state.swingLight,
        x - zone.size / 2,
        y - zone.size / 2,
        zone.size,
        zone.size
      );
    }
    context.globalAlpha = 1;
    // Peach blossom petals drifting down.
    for (const petal of state.petals) {
      if (motion) {
        petal.y += petal.speed * step;
        petal.x += petal.drift * step;
        petal.angle += petal.spin * step;
      }
      const margin = 34;
      if (petal.y > height + margin) {
        petal.y = -margin;
        petal.x = (((petal.x + width * 0.7) % (width + margin * 2)) + margin) % (width + margin * 2) - margin;
        petal.angle = (petal.phase * 0.37) % TAU;
      }
      if (petal.x > width + margin) petal.x = -margin;
      const sway = Math.sin(time * petal.swaySpeed + petal.phase) * petal.sway;
      const flutter = Math.cos(time * petal.spin * 1.6 + petal.phase);
      context.save();
      context.translate(petal.x + sway, petal.y);
      context.rotate(petal.angle);
      context.scale(1, 0.25 + Math.abs(flutter) * 0.75);
      context.globalAlpha = petal.alpha;
      context.drawImage(
        state.blossomSprites[Math.floor(petal.phase * 100) % state.blossomSprites.length],
        -petal.size / 2,
        -petal.size / 2,
        petal.size,
        petal.size
      );
      context.restore();
    }
    context.globalAlpha = 1;
  }

  /**
   * 「雪宫」 drawer, back to front: moon/wall halos, lantern warm glow with a
   * breathing flicker, snow with near/far depth, the odd plum petal.
   */
  function drawPalace(context, width, height, time, state, motion, dt) {
    const step = Math.min(0.1, Math.max(0, dt || 0));
    // Moon and red-wall ambient halos.
    for (const halo of state.halos) {
      const breath = 0.5 + 0.5 * Math.sin(time * halo.speed + halo.phase);
      const size = Math.max(width, height) * halo.size * (0.92 + breath * 0.18);
      context.globalAlpha = halo.alpha * (0.55 + breath * 0.6);
      context.drawImage(
        halo.sprite === "warm" ? state.warmGlow : state.moonGlow,
        halo.x * width - size / 2,
        halo.y * height - size / 2,
        size,
        size
      );
    }
    context.globalAlpha = 1;
    // Lantern glow: slow breath with a quick warm flicker.
    context.save();
    context.globalCompositeOperation = "lighter";
    for (const lantern of state.lanterns) {
      const breath = 0.5 + 0.5 * Math.sin(time * lantern.speed + lantern.phase);
      const flicker =
        0.78 +
        0.14 * Math.sin(time * 7.3 + lantern.phase * 5) +
        0.08 * Math.sin(time * 11.7 + lantern.phase * 2.1);
      const strength = (0.35 + breath * 0.65) * (motion ? flicker : 1);
      const size = Math.min(width, height) * lantern.size * (0.85 + breath * 0.3);
      const x = lantern.x * width + Math.sin(time * 0.35 + lantern.phase) * 2;
      const y = lantern.y * height + Math.sin(time * 0.6 + lantern.phase * 1.7) * 1.5;
      context.globalAlpha = lantern.alpha * strength;
      context.drawImage(state.lanternWarm, x - size / 2, y - size / 2, size, size);
      context.globalAlpha = lantern.alpha * strength * 0.55;
      context.drawImage(state.lanternCore, x - size * 0.2, y - size * 0.2, size * 0.4, size * 0.4);
    }
    context.restore();
    context.globalAlpha = 1;
    // Snow: big near flakes and tiny far flakes drifting down.
    for (const flake of state.snow) {
      if (motion) {
        flake.y += flake.speed * step;
        flake.x += flake.drift * step;
      }
      const margin = 24;
      if (flake.y > height + margin) {
        flake.y = -margin;
        flake.x = (((flake.x + width * 0.6) % (width + margin * 2)) + margin) % (width + margin * 2) - margin;
      }
      if (flake.x > width + margin) flake.x = -margin;
      const sway = Math.sin(time * flake.swaySpeed + flake.phase) * flake.sway;
      const size = flake.size * 2.4;
      const sprite = state.snowSprites[Math.floor(flake.phase * 10) % state.snowSprites.length];
      context.globalAlpha = flake.alpha * (0.75 + 0.25 * Math.sin(time * 0.8 + flake.phase));
      context.drawImage(sprite, flake.x + sway - size / 2, flake.y - size / 2, size, size);
    }
    context.globalAlpha = 1;
    // Occasional plum petals drifting down from the branches.
    for (const petal of state.petals) {
      if (motion) {
        petal.y += petal.speed * step;
        petal.x += petal.drift * step;
        petal.angle += petal.spin * step;
      }
      const margin = 30;
      if (petal.y > height + margin) {
        petal.y = -margin;
        petal.x = (((petal.x + width * 0.7) % (width + margin * 2)) + margin) % (width + margin * 2) - margin;
        petal.angle = (petal.phase * 0.37) % TAU;
      }
      if (petal.x > width + margin) petal.x = -margin;
      const sway = Math.sin(time * petal.swaySpeed + petal.phase) * petal.sway;
      const flutter = Math.cos(time * petal.spin * 1.6 + petal.phase);
      context.save();
      context.translate(petal.x + sway, petal.y);
      context.rotate(petal.angle);
      context.scale(1, 0.25 + Math.abs(flutter) * 0.75);
      context.globalAlpha = petal.alpha;
      context.drawImage(
        state.petalSprites[Math.floor(petal.phase * 100) % state.petalSprites.length],
        -petal.size / 2,
        -petal.size / 2,
        petal.size,
        petal.size
      );
      context.restore();
    }
    context.globalAlpha = 1;
  }

  /**
   * 「森社」 drawer, back to front: sun halo, leaf light patches twinkling
   * across the canopy, Tyndall shafts slowly swinging, drifting dust motes
   * and fireflies, near canopy leaves swaying.
   */
  function drawShrine(context, width, height, time, state, motion, dt) {
    // Sun halo and warm forest glow.
    for (const halo of state.halos) {
      const breath = 0.5 + 0.5 * Math.sin(time * halo.speed + halo.phase);
      const size = Math.max(width, height) * halo.size * (0.9 + breath * 0.22);
      const drift = Math.sin(time * 0.07 + halo.phase) * 12;
      context.globalAlpha = halo.alpha * (0.5 + breath * 0.65);
      context.drawImage(
        halo.sprite === "green" ? state.greenGlow : state.sunGlow,
        halo.x * width + drift - size / 2,
        halo.y * height - size / 2,
        size,
        size
      );
    }
    context.globalAlpha = 1;
    // Leaf light patches: bright twinkles where sunlight slips through.
    context.save();
    context.globalCompositeOperation = "lighter";
    for (const leaf of state.leaves) {
      const twinkle = Math.max(0, Math.sin(time * leaf.speed + leaf.phase));
      const alpha = leaf.alpha * Math.pow(twinkle, 2.4);
      if (alpha < 0.03) continue;
      const size = leaf.size * (1 + twinkle * 0.8);
      context.globalAlpha = alpha;
      context.drawImage(state.spark, leaf.x - size / 2, leaf.y - size / 2, size, size);
    }
    context.restore();
    context.globalAlpha = 1;
    // Tyndall shafts: long soft cones slowly swinging about the sun spot.
    for (const ray of state.rays) {
      const sway = motion
        ? Math.sin(time * ray.swaySpeed + ray.phase) * ray.sway +
          Math.sin(time * ray.swaySpeed * 2.3 + ray.phase * 1.6) * ray.sway * 0.35
        : 0;
      const breath = 0.5 + 0.5 * Math.sin(time * ray.swaySpeed * 1.4 + ray.phase);
      const angle = ray.angle + sway;
      context.save();
      context.translate(ray.x, ray.y);
      context.rotate(angle - Math.PI / 2 - 0.5);
      context.globalAlpha = ray.alpha * (0.55 + breath * 0.55);
      context.drawImage(
        ray.phase > 3.5 ? state.rayWarm : state.rayLight,
        -ray.width / 2,
        0,
        ray.width,
        ray.length
      );
      context.restore();
    }
    context.globalAlpha = 1;
    // Dust motes and fireflies wandering slowly.
    context.save();
    context.globalCompositeOperation = "lighter";
    for (const mote of state.motes) {
      const wanderX = Math.sin(time * mote.speed + mote.phase) * mote.radius;
      const wanderY = Math.cos(time * mote.speed * 0.7 + mote.phase * 1.3) * mote.radius * 0.7;
      const blink = 0.5 + 0.5 * Math.sin(time * (mote.warm ? 1.8 : 1.1) + mote.phase * 3);
      const size = mote.size * (0.8 + blink * 0.6);
      context.globalAlpha = mote.alpha * (0.3 + 0.7 * blink);
      context.drawImage(
        mote.warm ? state.fireGlow : state.dustGlow,
        mote.x + wanderX - size / 2,
        mote.y + wanderY - size / 2,
        size,
        size
      );
    }
    context.restore();
    context.globalAlpha = 1;
    // Near canopy leaves: dark soft silhouettes swaying at the top.
    for (const bough of state.boughs) {
      const gust = motion
        ? Math.sin(time * bough.speed + bough.phase) * 0.7 +
          Math.sin(time * bough.speed * 2.2 + bough.phase * 1.4) * 0.3
        : 0;
      const x = bough.x + gust * bough.swayX;
      const y = bough.y + Math.cos(time * bough.speed * 0.8 + bough.phase) * bough.swayY;
      const breath = 0.5 + 0.5 * Math.sin(time * bough.speed + bough.phase * 0.7);
      context.globalAlpha = bough.alpha * (0.5 + breath * 0.5);
      context.drawImage(
        state.leafShade,
        x - bough.size / 2,
        y - bough.size / 2,
        bough.size,
        bough.size
      );
    }
    context.globalAlpha = 1;
  }

  const DRAWERS = {
    hills: drawHills,
    coast: drawCoast,
    night: drawNight,
    magnolia: drawMagnolia,
    sky: drawSky,
    jiangnan: drawJiangnan,
    palace: drawPalace,
    shrine: drawShrine,
    butterfly: drawButterfly,
    "butterfly-night": drawButterflyNight,
    suimo: drawSuimo,
    title: function (context, width, height, time, state) {
      // Settings thumbnail: a tiny glowing dot on a warm sunset disc.
      const x = width * 0.78;
      const y = height * 0.32;
      context.globalAlpha = 0.9;
      context.drawImage(state.glow, x - 26, y - 26, 52, 52);
      context.globalAlpha = 0.55 + 0.45 * Math.sin(time * 1.2);
      context.fillStyle = "rgba(255, 244, 210, 0.95)";
      context.beginPath();
      context.arc(x, y, 2.2, 0, TAU);
      context.fill();
      context.globalAlpha = 1;
    },
  };

  /* ------------------------------------------------------------------ */
  /* v0.15: 「蝶影」/「蝶影夜」 quiet butterfly motes (video fallback)     */
  /* ------------------------------------------------------------------ */

  function buildButterfly(width, height, dpr, sceneKey) {
    const night = sceneKey === "butterfly-night";
    const rand = mulberry32(night ? 0x7c3e11 : 0x51d0b7);
    const count = clamp(Math.round(width / 38), 10, 22);
    const sparkles = [];
    for (let index = 0; index < count; index += 1) {
      const tone = rand();
      sparkles.push({
        x: rand() * width,
        y: rand() * height,
        size: (night ? 7 : 8) + rand() * 12,
        speed: 0.35 + rand() * 0.5,
        sway: (0.4 + rand() * 0.6) * (rand() > 0.5 ? 1 : -1),
        swaySpeed: 0.5 + rand() * 0.7,
        rise: 0.004 + rand() * 0.012,
        phase: rand() * TAU,
        alpha: 0.32 + rand() * 0.5,
        warm: tone > 0.42,
        flutter: 1.6 + rand() * 1.6
      });
    }
    return {
      sparkles,
      glowWarm: makeGlowSprite(night ? "190, 214, 255" : "255, 232, 180", 128),
      glowCool: makeGlowSprite(night ? "150, 178, 255" : "255, 196, 226", 128)
    };
  }

  function drawButterflyMotes(context, width, height, time, state, motion) {
    context.save();
    context.globalCompositeOperation = "lighter";
    for (const mote of state.sparkles) {
      const t = motion ? time : 0;
      const driftX = Math.sin(t * mote.swaySpeed + mote.phase) * mote.sway * 26;
      const driftY = motion
        ? ((t * mote.rise * height) % (height + 80)) - 40
        : 0;
      const bob = Math.sin(t * mote.swaySpeed * 2.1 + mote.phase * 1.7) * 8;
      const flutter = motion ? 0.55 + 0.45 * Math.abs(Math.sin(t * mote.flutter + mote.phase)) : 0.8;
      const size = mote.size * (0.85 + flutter * 0.35);
      const x = ((mote.x + driftX) % (width + 60)) + 30;
      const y = (mote.y + driftY + bob) % (height + 60) - 30;
      context.globalAlpha = mote.alpha * (0.55 + flutter * 0.45);
      context.drawImage(
        mote.warm ? state.glowWarm : state.glowCool,
        x - size / 2,
        y - size / 2,
        size,
        size
      );
    }
    context.restore();
    context.globalAlpha = 1;
  }

  function drawButterfly(context, width, height, time, state, motion) {
    drawButterflyMotes(context, width, height, time, state, motion);
  }

  function drawButterflyNight(context, width, height, time, state, motion) {
    drawButterflyMotes(context, width, height, time, state, motion);
  }

  /* ------------------------------------------------------------------ */
  /* v0.15.1: 「岁末」 suimo — embossed-paper snow-night courtyard card.    */
  /*   Snow flurries with near/far depth, breathing warm lantern glow     */
  /*   (three red lanterns, lit windows + the stone lantern), and two soft */
  /*   golden fireworks whose sparks twinkle and drift down slowly.        */
  /* ------------------------------------------------------------------ */

  function buildSuimo(width, height) {
    const rand = mulberry32(0x5a0f1e);
    // Snow: many tiny far flakes + fewer big near flakes, same depth read as
    // 「雪宫」 but slightly sparser so the calligraphy and courtyard stay crisp.
    const snow = [];
    const snowCount = Math.round(clamp(width * 0.1, 46, 104));
    for (let index = 0; index < snowCount; index += 1) {
      const depth = rand();
      snow.push({
        x: rand() * width,
        y: rand() * height,
        depth,
        size: 1.5 + depth * 4.2,
        speed: 16 + depth * 44 + rand() * 10,
        drift: 7 + depth * 14,
        sway: 5 + depth * 13,
        swaySpeed: 0.45 + rand() * 0.75,
        phase: rand() * TAU,
        alpha: 0.32 + depth * 0.5
      });
    }
    // Lantern glow: the two big red lanterns under the eave, the two smaller
    // ones deeper in the courtyard, the lit lattice windows and the snow-
    // covered stone lantern at the bottom centre. Each breathes on its own
    // slow cycle with a quick flicker at the peak.
    const lanterns = [
      { x: 0.245, y: 0.275, size: 0.24, phase: 0.2, speed: 0.5, alpha: 0.56 },
      { x: 0.485, y: 0.42, size: 0.16, phase: 1.5, speed: 0.44, alpha: 0.48 },
      { x: 0.415, y: 0.525, size: 0.11, phase: 2.7, speed: 0.58, alpha: 0.4 },
      { x: 0.38, y: 0.52, size: 0.09, phase: 0.9, speed: 0.52, alpha: 0.32 },
      { x: 0.285, y: 0.52, size: 0.13, phase: 3.1, speed: 0.46, alpha: 0.36 },
      { x: 0.52, y: 0.57, size: 0.09, phase: 1.9, speed: 0.54, alpha: 0.28 },
      { x: 0.905, y: 0.555, size: 0.1, phase: 2.4, speed: 0.48, alpha: 0.26 },
      { x: 0.64, y: 0.8, size: 0.09, phase: 0.6, speed: 0.6, alpha: 0.34 }
    ];
    // Fireworks in the upper-right night sky: a golden main burst and a
    // smaller echo to its lower right. Sparks twinkle and drift down.
    const fireworks = [
      { x: 0.68, y: 0.17, size: 0.3, sparks: 26, phase: 0.35, speed: 0.36, alpha: 0.62 },
      { x: 0.915, y: 0.235, size: 0.17, sparks: 12, phase: 2.2, speed: 0.3, alpha: 0.5 }
    ];
    return {
      snow,
      lanterns,
      fireworks,
      snowSprites: [
        makeGlowSprite("246, 250, 255", 32),
        makeGlowSprite("255, 228, 214", 32)
      ],
      lanternWarm: makeGlowSprite("255, 150, 84", 128),
      lanternCore: makeGlowSprite("255, 226, 170", 64),
      fireworkGlow: makeGlowSprite("255, 206, 120", 128),
      fireworkSpark: makeGlowSprite("255, 236, 186", 32),
      nightGlow: makeGlowSprite("150, 186, 236", 192)
    };
  }

  function drawSuimo(context, width, height, time, state, motion, dt) {
    const step = Math.min(0.1, Math.max(0, dt || 0));
    // Cool night-sky ambient halo behind the fireworks.
    for (const firework of state.fireworks) {
      const breath = 0.5 + 0.5 * Math.sin(time * 0.3 + firework.phase);
      const halo = Math.max(width, height) * 0.28 * (0.95 + breath * 0.2);
      context.globalAlpha = 0.07 + breath * 0.05;
      context.drawImage(
        state.nightGlow,
        firework.x * width - halo / 2,
        firework.y * height - halo / 2,
        halo,
        halo
      );
    }
    context.globalAlpha = 1;

    // Fireworks: soft golden bloom plus twinkling sparks drifting down.
    context.save();
    context.globalCompositeOperation = "lighter";
    for (const firework of state.fireworks) {
      const fx = firework.x * width;
      const fy = firework.y * height;
      const burst = Math.max(width, height) * firework.size;
      const pulse = 0.55 + 0.45 * Math.sin(time * firework.speed + firework.phase);
      const twinkle = motion
        ? 0.72 + 0.2 * Math.sin(time * 3.4 + firework.phase * 3) + 0.08 * Math.sin(time * 7.1 + firework.phase)
        : 0.85;
      context.globalAlpha = firework.alpha * (0.45 + pulse * 0.55) * twinkle;
      context.drawImage(
        state.fireworkGlow,
        fx - burst / 2,
        fy - burst / 2,
        burst,
        burst
      );
      const count = firework.sparks;
      for (let index = 0; index < count; index += 1) {
        const angle = (index / count) * TAU + firework.phase * 0.13;
        const reach = (0.22 + 0.78 * (((index * 37) % 100) / 100)) * burst * 0.42;
        const fall = motion
          ? ((time * 0.018 * burst + index * 5.3) % (burst * 0.3))
          : 0;
        const sparkle = motion
          ? 0.35 + 0.65 * Math.abs(Math.sin(time * 1.8 + index * 1.7 + firework.phase))
          : 0.7;
        const x = fx + Math.cos(angle) * reach;
        const y = fy + Math.sin(angle) * reach * 0.72 + fall;
        const size = 5 + (index % 5) * 1.6;
        context.globalAlpha = firework.alpha * sparkle * 0.85;
        context.drawImage(state.fireworkSpark, x - size / 2, y - size / 2, size, size);
      }
    }
    context.restore();
    context.globalAlpha = 1;

    // Lantern glow: slow breathing warm bloom with a quick flicker.
    context.save();
    context.globalCompositeOperation = "lighter";
    for (const lantern of state.lanterns) {
      const breath = 0.5 + 0.5 * Math.sin(time * lantern.speed + lantern.phase);
      const flicker =
        0.78 +
        0.14 * Math.sin(time * 6.9 + lantern.phase * 5) +
        0.08 * Math.sin(time * 11.3 + lantern.phase * 2.1);
      const strength = (0.35 + breath * 0.65) * (motion ? flicker : 1);
      const size = Math.min(width, height) * lantern.size * (0.85 + breath * 0.3);
      const x = lantern.x * width + Math.sin(time * 0.32 + lantern.phase) * 2;
      const y = lantern.y * height + Math.sin(time * 0.55 + lantern.phase * 1.7) * 1.5;
      context.globalAlpha = lantern.alpha * strength;
      context.drawImage(state.lanternWarm, x - size / 2, y - size / 2, size, size);
      context.globalAlpha = lantern.alpha * strength * 0.55;
      context.drawImage(state.lanternCore, x - size * 0.2, y - size * 0.2, size * 0.4, size * 0.4);
    }
    context.restore();
    context.globalAlpha = 1;

    // Snow flurries: near big flakes, far tiny flakes, drifting down.
    for (const flake of state.snow) {
      if (motion) {
        flake.y += flake.speed * step;
        flake.x += flake.drift * step;
      }
      const margin = 24;
      if (flake.y > height + margin) {
        flake.y = -margin;
        flake.x = (((flake.x + width * 0.6) % (width + margin * 2)) + margin) % (width + margin * 2) - margin;
      }
      if (flake.x > width + margin) flake.x = -margin;
      const sway = Math.sin(time * flake.swaySpeed + flake.phase) * flake.sway;
      const size = flake.size * 2.4;
      const sprite = state.snowSprites[Math.floor(flake.phase * 10) % state.snowSprites.length];
      context.globalAlpha = flake.alpha * (0.75 + 0.25 * Math.sin(time * 0.8 + flake.phase));
      context.drawImage(sprite, flake.x + sway - size / 2, flake.y - size / 2, size, size);
    }
    context.globalAlpha = 1;
  }

  const BUILDERS = {
    hills: buildHills,
    coast: buildCoast,
    night: buildNight,
    magnolia: buildMagnolia,
    sky: buildSky,
    jiangnan: buildJiangnan,
    palace: buildPalace,
    shrine: buildShrine,
    butterfly: function (width, height, dpr) {
      return buildButterfly(width, height, dpr, "butterfly");
    },
    "butterfly-night": function (width, height, dpr) {
      return buildButterfly(width, height, dpr, "butterfly-night");
    },
    suimo: buildSuimo,
    title: function (width, height) {
      return { glow: makeGlowSprite("255, 210, 140", 128) };
    }
  };

  function createQualityController() {
    let level = "full";
    const levels = ["full", "medium", "low"];
    let samples = [];
    let lastSwitch = 0;

    function currentInterval() {
      return FRAME_INTERVALS[level];
    }

    function setBattery(low) {
      if (low && level !== "low") level = "low";
    }

    function noteFrame(now, previousNow) {
      if (!previousNow) return;
      const span = now - previousNow;
      if (span <= 0 || span > 500) return;
      samples.push(span);
      if (samples.length > 24) samples.shift();
      if (samples.length < 16) return;
      const sorted = samples.slice().sort((a, b) => a - b);
      const median = sorted[Math.floor(sorted.length / 2)];
      if (now - lastSwitch < 900) return;
      const index = levels.indexOf(level);
      if (median > 42 && index < levels.length - 1) {
        level = levels[index + 1];
        lastSwitch = now;
        samples = [];
      } else if (median < 30 && index > 0) {
        level = levels[index - 1];
        lastSwitch = now;
        samples = [];
      }
    }

    return {
      get level() {
        return level;
      },
      interval: currentInterval,
      setBattery,
      noteFrame,
      reset() {
        level = "full";
        samples = [];
        lastSwitch = 0;
      }
    };
  }

  function createAnimeFx(canvas) {
    if (!canvas || typeof canvas.getContext !== "function") {
      return {
        setScene() {},
        setMotion() {},
        setBlocked() {},
        setPaused() {},
        getScene: () => "",
        destroy() {}
      };
    }
    const context = canvas.getContext("2d", { alpha: true });
    const motionQuery =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    let sceneKey = "";
    let sceneState = null;
    let motionRequested = true;
    let paused = false;
    let blocked = false;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let elapsed = 0;
    let lastTime = 0;
    let lastDraw = 0;
    let animationFrame = 0;
    let resizeFrame = 0;
    const quality = createQualityController();

    function canPlay() {
      return Boolean(
        sceneKey &&
          DRAWERS[sceneKey] &&
          motionQuery &&
          !motionQuery.matches &&
          motionRequested &&
          !paused &&
          !blocked &&
          !document.hidden
      );
    }

    function measure() {
      const rect = canvas.getBoundingClientRect();
      const measured = rect.width > 1 && rect.height > 1;
      const nextWidth = Math.max(1, Math.round(rect.width || window.innerWidth));
      const nextHeight = Math.max(1, Math.round(rect.height || window.innerHeight));
      const nextDpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      return { nextWidth, nextHeight, nextDpr, measured };
    }

    function drawFrame(time, dt) {
      if (!sceneKey || !sceneState) return;
      // A hidden (`.has-custom`) or display:none canvas measures 0x0: skip
      // drawing rather than clearing the last good frame.
      if (!width || !height) return;
      const targetWidth = Math.round(width * dpr);
      const targetHeight = Math.round(height * dpr);
      if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
        canvas.width = targetWidth;
        canvas.height = targetHeight;
      }
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);
      DRAWERS[sceneKey](context, width, height, time, sceneState, !motionQuery.matches && motionRequested, dt);
    }

    function stopLoop() {
      if (animationFrame) cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      lastDraw = 0;
      lastTime = 0;
    }

    function loop(now) {
      animationFrame = 0;
      if (!canPlay()) return;
      if (!lastDraw) lastDraw = now;
      if (lastTime) quality.noteFrame(now, lastTime);
      lastTime = now;
      if (now - lastDraw >= quality.interval() - 1) {
        const dt = Math.min(0.1, Math.max(0, (now - lastDraw) / 1000));
        lastDraw = now;
        elapsed += dt;
        drawFrame(elapsed, dt);
      }
      animationFrame = requestAnimationFrame(loop);
    }

    function setStatus(status) {
      canvas.dataset.animeState = status;
    }

    function syncPlayback() {
      if (!sceneKey || !sceneState) {
        stopLoop();
        setStatus("idle");
        return;
      }
      if (blocked) {
        stopLoop();
        setStatus("blocked");
        return;
      }
      if (canPlay()) {
        setStatus("playing");
        if (!animationFrame) {
          lastDraw = 0;
          animationFrame = requestAnimationFrame(loop);
        }
        return;
      }
      stopLoop();
      drawFrame(elapsed, 0);
      setStatus("static");
    }

    function rebuild() {
      if (!sceneKey || !BUILDERS[sceneKey]) return;
      const size = measure();
      if (!size.measured) {
        // Canvas is hidden right now; retry on the next resize/visibility.
        width = 0;
        height = 0;
        sceneState = BUILDERS[sceneKey](1, 1, 1);
        return;
      }
      width = size.nextWidth;
      height = size.nextHeight;
      dpr = size.nextDpr;
      sceneState = BUILDERS[sceneKey](width, height, dpr);
      drawFrame(elapsed, 0);
    }

    /**
     * Retries building the current scene when the canvas gained a real size
     * (it was hidden while `.has-custom` or the page was backgrounded).
     */
    function ensureBuilt() {
      if (!sceneKey || !BUILDERS[sceneKey]) return;
      if (width && height) return;
      rebuild();
    }

    function setScene(key) {
      const next = typeof key === "string" && BUILDERS[key] ? key : "";
      if (next === sceneKey) return;
      stopLoop();
      sceneKey = next;
      sceneState = null;
      elapsed = 0;
      quality.reset();
      canvas.dataset.animeEffect = next;
      if (!next) {
        setStatus("idle");
        return;
      }
      rebuild();
      syncPlayback();
    }

    function setMotion(enabled) {
      motionRequested = Boolean(enabled);
      ensureBuilt();
      syncPlayback();
    }

    function setBlocked(next) {
      blocked = Boolean(next);
      if (!blocked) ensureBuilt();
      syncPlayback();
    }

    function setPaused(next) {
      paused = Boolean(next);
      if (!paused) ensureBuilt();
      syncPlayback();
    }

    function handleVisibility() {
      if (!document.hidden) ensureBuilt();
      syncPlayback();
    }

    function handleMotionPreference() {
      syncPlayback();
    }

    function handleResize() {
      if (resizeFrame) cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => {
        resizeFrame = 0;
        if (!sceneKey) return;
        const size = measure();
        if (!size.measured) return;
        if (size.nextWidth === width && size.nextHeight === height && size.nextDpr === dpr) return;
        width = size.nextWidth;
        height = size.nextHeight;
        dpr = size.nextDpr;
        sceneState = BUILDERS[sceneKey](width, height, dpr);
        drawFrame(elapsed, 0);
      });
    }

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("resize", handleResize, { passive: true });
    if (motionQuery) {
      if (typeof motionQuery.addEventListener === "function") {
        motionQuery.addEventListener("change", handleMotionPreference);
      } else if (typeof motionQuery.addListener === "function") {
        motionQuery.addListener(handleMotionPreference);
      }
    }

    setStatus("idle");

    return {
      setScene,
      setMotion,
      setBlocked,
      setPaused,
      getScene: () => sceneKey,
      getState: () => ({ scene: sceneKey, state: canvas.dataset.animeState, elapsed }),
      destroy() {
        stopLoop();
        if (resizeFrame) cancelAnimationFrame(resizeFrame);
        document.removeEventListener("visibilitychange", handleVisibility);
        window.removeEventListener("resize", handleResize);
        if (motionQuery) {
          if (typeof motionQuery.removeEventListener === "function") {
            motionQuery.removeEventListener("change", handleMotionPreference);
          } else if (typeof motionQuery.removeListener === "function") {
            motionQuery.removeListener(handleMotionPreference);
          }
        }
      }
    };
  }

  const hasEffect = (key) => typeof key === "string" && hasOwn(DRAWERS, key);

  const api = {
    EFFECT_KEYS: Object.freeze(Object.keys(DRAWERS)),
    FRAME_INTERVALS,
    createQualityController,
    createAnimeFx,
    hasEffect,
    EFFECT_KEY,
    EFFECT_TIME
  };

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.MirageAnimeFx = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
