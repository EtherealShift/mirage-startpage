(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.MirageLiveWallpaper = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const TAU = Math.PI * 2;
  const FRAME_INTERVAL = 1000 / 30;
  const MAX_DPR = 1.5;
  // Frame interval presets used by the adaptive quality controller:
  //   30fps normal, 20fps when the device is busy or saving battery.
  const FRAME_INTERVALS = { full: 1000 / 30, medium: 1000 / 20, low: 1000 / 12 };
  // Star twinkle buckets: quantising alpha per bucket lets consecutive stars
  // share one fillStyle string instead of formatting a new rgba() per star.
  const ALPHA_BUCKETS = 16;
  const STAR_COLORS = ["244,248,255", "209,228,255", "255,236,208", "218,211,255"];
  const BOKEH_COLORS = [
    "88,230,255",
    "255,94,199",
    "255,183,113",
    "160,123,255",
    "78,121,255",
    "255,116,145"
  ];
  const AURORA_CURTAINS = [
    {
      base: 0.56,
      amp: 0.052,
      freq: 2.4,
      speed: 0.16,
      phase: 0.6,
      height: 0.27,
      alpha: 0.5,
      width: 5.2,
      palette: ["112,86,255", "82,137,255", "72,210,220", "132,244,224"]
    },
    {
      base: 0.665,
      amp: 0.058,
      freq: 1.9,
      speed: 0.21,
      phase: 2.4,
      height: 0.25,
      alpha: 0.78,
      width: 5.8,
      palette: ["54,126,192", "50,200,170", "92,255,172", "198,255,208"]
    },
    {
      base: 0.61,
      amp: 0.044,
      freq: 3.1,
      speed: 0.26,
      phase: 4.7,
      height: 0.22,
      alpha: 0.62,
      width: 4.6,
      palette: ["94,92,255", "64,173,215", "106,255,196", "210,255,225"]
    },
    {
      base: 0.7,
      amp: 0.032,
      freq: 2.8,
      speed: 0.19,
      phase: 5.6,
      height: 0.18,
      alpha: 0.4,
      width: 4.4,
      palette: ["255,116,218", "154,124,255", "88,220,204", "176,255,214"]
    }
  ];

  let sharedGlow = null;

  function createQualityController(intervalMap) {
    let level = "full";
    let samples = [];
    let slowBurst = 0;
    let fastBurst = 0;
    let batteryLow = false;

    function currentInterval() {
      if (batteryLow && level === "full") return intervalMap.medium;
      return intervalMap[level];
    }

    function setLevel(next) {
      level = next;
      samples = [];
    }

    function noteFrame(now, previousNow) {
      const span = now - previousNow;
      if (!(span > 0)) return;
      samples.push(span);
      if (samples.length > 16) samples.shift();
      if (samples.length < 8) return;
      const sorted = samples.slice().sort((a, b) => a - b);
      const median = sorted[Math.floor(sorted.length / 2)];
      if (median > intervalMap.full * 1.45) {
        slowBurst += 1;
        fastBurst = 0;
        // A slow window must repeat before lowering: one tab switch or GC
        // pause should not cost a frame-rate level.
        if (slowBurst >= 2) {
          slowBurst = 0;
          if (level === "full") setLevel("medium");
          else if (level === "medium") setLevel("low");
        }
      } else if (median < intervalMap.full * 1.2) {
        fastBurst += 1;
        slowBurst = 0;
        if (fastBurst >= 3) {
          fastBurst = 0;
          if (level === "low") setLevel("medium");
          else if (level === "medium") setLevel("full");
        }
      } else {
        slowBurst = 0;
        fastBurst = 0;
      }
    }

    return {
      get level() {
        return level;
      },
      get batteryLow() {
        return batteryLow;
      },
      interval: currentInterval,
      noteFrame,
      setBattery(low) {
        batteryLow = Boolean(low);
      },
      reset() {
        setLevel("full");
        slowBurst = 0;
        fastBurst = 0;
        batteryLow = false;
      }
    };
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function rgba(rgb, alpha) {
    return "rgba(" + rgb + "," + clamp(alpha, 0, 1).toFixed(4) + ")";
  }

  function makeCanvas(width, height) {
    const buffer = document.createElement("canvas");
    buffer.width = Math.max(1, Math.round(width));
    buffer.height = Math.max(1, Math.round(height));
    return buffer;
  }

  function makeGlowSprite(rgb, size = 96) {
    const buffer = makeCanvas(size, size);
    const context = buffer.getContext("2d");
    if (!context) return buffer;
    const half = size / 2;
    const gradient = context.createRadialGradient(half, half, 0, half, half, half);
    gradient.addColorStop(0, rgba(rgb, 1));
    gradient.addColorStop(0.22, rgba(rgb, 0.55));
    gradient.addColorStop(0.52, rgba(rgb, 0.17));
    gradient.addColorStop(1, rgba(rgb, 0));
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
    return buffer;
  }

  function getSharedGlow() {
    if (!sharedGlow) sharedGlow = makeGlowSprite("255,255,255");
    return sharedGlow;
  }

  function addBlob(context, x, y, radiusX, radiusY, rgb, alpha) {
    context.save();
    context.translate(x, y);
    context.scale(1, radiusY / Math.max(0.001, radiusX));
    const gradient = context.createRadialGradient(0, 0, 0, 0, 0, radiusX);
    gradient.addColorStop(0, rgba(rgb, alpha));
    gradient.addColorStop(0.42, rgba(rgb, alpha * 0.56));
    gradient.addColorStop(1, rgba(rgb, 0));
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(0, 0, radiusX, 0, TAU);
    context.fill();
    context.restore();
  }

  function makeStars(rand, count, options = {}) {
    const stars = [];
    const yMax = options.yMax ?? 1;
    const sizeMax = options.sizeMax ?? 1.5;
    const driftX = options.driftX ?? 0.0012;
    const driftY = options.driftY ?? 0.00035;
    for (let index = 0; index < count; index += 1) {
      const r = 0.32 + Math.pow(rand(), 2.15) * sizeMax;
      const colorIndex = Math.floor(rand() * STAR_COLORS.length);
      stars.push({
        x: rand(),
        y: rand() * yMax,
        r,
        bright: r > 1.08 || rand() < 0.055,
        colorIndex,
        alpha: 0.38 + rand() * 0.6,
        phase: rand() * TAU,
        speed: 0.35 + rand() * 1.35,
        driftX: driftX * (0.4 + rand() * 0.9),
        driftY: driftY * (0.4 + rand() * 0.9)
      });
    }
    return stars;
  }

  const STAR_COLOR_COUNT = STAR_COLORS.length;
  // Shared scratch buffers: star buckets are filled each frame and emptied
  // again, so no per-frame allocation happens for the star layer.
  const starGroups = Array.from({ length: STAR_COLOR_COUNT }, () =>
    Array.from({ length: ALPHA_BUCKETS + 1 }, () => ({
      count: 0,
      indices: [],
      xs: [],
      ys: []
    }))
  );

  function drawStars(context, width, height, time, stars, glow) {
    const glowStars = [];
    for (let index = 0; index < stars.length; index += 1) {
      const star = stars[index];
      let tx = star.x + time * star.driftX;
      tx -= Math.floor(tx);
      let ty = star.y + time * star.driftY;
      ty -= Math.floor(ty);
      const x = tx * width;
      const y = ty * height;
      const twinkle = 0.55 + 0.45 * Math.sin(time * star.speed + star.phase);
      const alpha = star.alpha * twinkle;
      // Quantise alpha so several stars can share one fillStyle string.
      const bucket = Math.min(ALPHA_BUCKETS, Math.max(0, Math.round(alpha * ALPHA_BUCKETS)));
      const group = starGroups[star.colorIndex][bucket];
      const slot = group.count;
      group.indices[slot] = index;
      group.xs[slot] = x;
      group.ys[slot] = y;
      group.count = slot + 1;
      if (star.bright) {
        glowStars.push(star, x, y, alpha);
      }
    }
    context.save();
    context.globalCompositeOperation = "lighter";
    for (let colorIndex = 0; colorIndex < STAR_COLOR_COUNT; colorIndex += 1) {
      const color = STAR_COLORS[colorIndex];
      const buckets = starGroups[colorIndex];
      for (let bucket = 0; bucket <= ALPHA_BUCKETS; bucket += 1) {
        const group = buckets[bucket];
        const count = group.count;
        if (!count) continue;
        context.fillStyle = rgba(color, bucket / ALPHA_BUCKETS);
        context.beginPath();
        for (let slot = 0; slot < count; slot += 1) {
          const star = stars[group.indices[slot]];
          const x = group.xs[slot];
          const y = group.ys[slot];
          context.moveTo(x + star.r, y);
          context.arc(x, y, star.r, 0, TAU);
        }
        context.fill();
        group.count = 0;
      }
    }
    for (let index = 0; index < glowStars.length; index += 4) {
      const star = glowStars[index];
      const x = glowStars[index + 1];
      const y = glowStars[index + 2];
      const size = star.r * 16;
      context.globalAlpha = glowStars[index + 3] * 0.3;
      context.drawImage(glow, x - size / 2, y - size / 2, size, size);
    }
    context.globalAlpha = 1;
    context.restore();
  }

  /* ------------------------------------------------------------------ */
  /* 星河流转                                                            */
  /* ------------------------------------------------------------------ */

  function buildStarfall(width, height) {
    const rand = mulberry32(0x51a7f411);
    const nebulaWidth = Math.max(240, Math.round(width * 0.55));
    const nebulaHeight = Math.max(160, Math.round(height * 0.55));
    // The sky + nebula + dust are static, so they are rendered once into an
    // offscreen canvas and then blitted as a single drawImage per frame.
    const nebula = makeCanvas(nebulaWidth, nebulaHeight);
    const brush = nebula.getContext("2d");
    const nw = nebula.width;
    const nh = nebula.height;

    const sky = brush.createLinearGradient(0, 0, nw, nh);
    sky.addColorStop(0, "#02040c");
    sky.addColorStop(0.42, "#091127");
    sky.addColorStop(0.74, "#171330");
    sky.addColorStop(1, "#211335");
    brush.fillStyle = sky;
    brush.fillRect(0, 0, nw, nh);

    const ax = nw * 0.03;
    const ay = nh * 0.96;
    const bx = nw * 0.97;
    const by = nh * 0.05;
    const palette = ["74,105,255", "142,88,255", "54,190,226", "255,126,205", "98,138,255"];

    brush.save();
    brush.globalCompositeOperation = "screen";
    brush.filter = "blur(10px)";
    for (let index = 0; index < 32; index += 1) {
      const along = rand();
      const spread = (rand() - 0.5) * nh * 0.2;
      const x = ax + (bx - ax) * along + spread * 0.55;
      const y = ay + (by - ay) * along + spread;
      const radius = nw * (0.05 + rand() * 0.12);
      addBlob(
        brush,
        x,
        y,
        radius,
        radius * (0.5 + rand() * 0.48),
        palette[index % palette.length],
        0.065 + rand() * 0.085
      );
    }
    brush.restore();

    // A brighter galactic core made from a few soft overlapping clouds.
    brush.save();
    brush.globalCompositeOperation = "screen";
    brush.filter = "blur(18px)";
    addBlob(brush, nw * 0.53, nh * 0.5, nw * 0.18, nh * 0.095, "140,156,255", 0.22);
    addBlob(brush, nw * 0.69, nh * 0.34, nw * 0.13, nh * 0.075, "206,138,255", 0.17);
    addBlob(brush, nw * 0.3, nh * 0.69, nw * 0.13, nh * 0.07, "54,186,227", 0.13);
    brush.restore();

    // Fine dust baked into the low-resolution sky layer.
    brush.save();
    brush.globalCompositeOperation = "lighter";
    for (let index = 0; index < 420; index += 1) {
      const along = rand();
      const spread = (rand() + rand() + rand() - 1.5) * nh * 0.135;
      const x = ax + (bx - ax) * along + spread * 0.6;
      const y = ay + (by - ay) * along + spread;
      const alpha = 0.1 + rand() * 0.42;
      const radius = 0.35 + rand() * 0.85;
      brush.fillStyle = rgba(rand() < 0.2 ? "255,220,192" : "206,224,255", alpha);
      brush.beginPath();
      brush.arc(x, y, radius, 0, TAU);
      brush.fill();
    }
    brush.restore();

    const stars = makeStars(rand, 250, { sizeMax: 1.55 });
    const meteors = [
      { start: 2.6, cycle: 18, duration: 1.25, sx: 0.86, sy: 0.12, dx: -0.38, dy: 0.22, width: 2 },
      { start: 9.4, cycle: 19, duration: 1.05, sx: 0.56, sy: 0.08, dx: -0.26, dy: 0.15, width: 1.5 },
      { start: 14.8, cycle: 23, duration: 1.35, sx: 0.92, sy: 0.24, dx: -0.33, dy: 0.18, width: 1.8 }
    ];
    return {
      nebula,
      stars,
      meteors,
      glow: getSharedGlow(),
      starGlow: makeGlowSprite("207,229,255", 64)
    };
  }

  function drawStarfall(context, width, height, time, state) {
    context.save();
    context.fillStyle = "#03050f";
    context.fillRect(0, 0, width, height);
    // Pre-multiplied rotation/scale matrix (no translate/rotate stack churn).
    const angle = Math.sin(time * 0.034) * 0.034;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const scale = 1.075;
    const halfW = (width * scale) / 2;
    const halfH = (height * scale) / 2;
    context.setTransform(
      cos, sin, -sin, cos,
      width / 2, height / 2
    );
    context.drawImage(state.nebula, -halfW, -halfH, width * scale, height * scale);
    context.restore();

    drawStars(context, width, height, time, state.stars, state.starGlow);

    context.save();
    context.globalCompositeOperation = "lighter";
    context.lineCap = "round";
    for (const meteor of state.meteors) {
      if (time < meteor.start) continue;
      const progress = ((time - meteor.start) % meteor.cycle) / meteor.duration;
      if (progress >= 1) continue;
      const fade = Math.sin(Math.PI * clamp(progress, 0, 1));
      const tailProgress = Math.max(0, progress - 0.25);
      const startX = meteor.sx * width;
      const startY = meteor.sy * height;
      const dx = meteor.dx * width;
      const dy = meteor.dy * height;
      const headX = startX + dx * progress;
      const headY = startY + dy * progress;
      const tailX = startX + dx * tailProgress;
      const tailY = startY + dy * tailProgress;
      const trail = context.createLinearGradient(tailX, tailY, headX, headY);
      trail.addColorStop(0, "rgba(155,200,255,0)");
      trail.addColorStop(0.62, "rgba(166,204,255," + (fade * 0.36).toFixed(3) + ")");
      trail.addColorStop(1, "rgba(241,248,255," + (fade * 0.95).toFixed(3) + ")");
      context.strokeStyle = trail;
      context.lineWidth = meteor.width;
      context.beginPath();
      context.moveTo(tailX, tailY);
      context.lineTo(headX, headY);
      context.stroke();
      context.globalAlpha = fade * 0.85;
      const glowSize = meteor.width * 13;
      context.drawImage(
        state.glow,
        headX - glowSize / 2,
        headY - glowSize / 2,
        glowSize,
        glowSize
      );
      context.globalAlpha = 1;
    }
    context.restore();
  }

  /* ------------------------------------------------------------------ */
  /* 极夜流光                                                            */
  /* ------------------------------------------------------------------ */

  function makeRidgePath(width, height, spec, rand) {
    const path = new Path2D();
    const steps = Math.max(24, Math.ceil(width / 20));
    path.moveTo(0, height);
    let jitter = 0;
    for (let index = 0; index <= steps; index += 1) {
      const x = index / steps;
      jitter = jitter * 0.84 + (rand() - 0.5) * 0.018;
      const ridge =
        0.57 * Math.sin(x * spec.f1 * TAU + spec.p1) +
        0.27 * Math.sin(x * spec.f2 * TAU + spec.p2) +
        0.16 * Math.sin(x * spec.f2 * 2.07 * TAU + spec.p1 * 1.7);
      const y = height * (spec.base + spec.amp * (ridge + jitter));
      path.lineTo(x * width, y);
    }
    path.lineTo(width, height);
    path.closePath();
    return path;
  }

  function buildAurora(width, height) {
    const rand = mulberry32(0xa0d0a11);
    const stars = makeStars(rand, 155, {
      yMax: 0.7,
      sizeMax: 1.3,
      driftX: 0.00035,
      driftY: 0
    });
    const ridgeSpecs = [
      { base: 0.715, amp: 0.07, f1: 4.7, f2: 11.2, p1: 0.8, p2: 2.1, color: "#0d2b3d" },
      { base: 0.795, amp: 0.063, f1: 3.2, f2: 8.0, p1: 2.8, p2: 0.6, color: "#071929" },
      { base: 0.878, amp: 0.055, f1: 2.4, f2: 6.1, p1: 5.1, p2: 1.4, color: "#020912" }
    ];
    const ridges = ridgeSpecs.map((spec) => ({
      color: spec.color,
      path: makeRidgePath(width, height, spec, rand)
    }));
    const bufferWidth = Math.max(180, Math.min(520, Math.round(width * 0.42)));
    const bufferHeight = Math.max(110, Math.round((bufferWidth * height) / width));
    const buffer = makeCanvas(bufferWidth, bufferHeight);
    // Static sky + horizon glow are baked once instead of two gradients per frame.
    const skyWidth = Math.max(160, Math.min(480, Math.round(width * 0.4)));
    const skyHeight = Math.max(110, Math.round((skyWidth * height) / width));
    const sky = makeCanvas(skyWidth, skyHeight);
    const skyBrush = sky.getContext("2d");
    if (skyBrush) {
      const base = skyBrush.createLinearGradient(0, 0, 0, skyHeight);
      base.addColorStop(0, "#020611");
      base.addColorStop(0.38, "#06142b");
      base.addColorStop(0.68, "#0a293e");
      base.addColorStop(1, "#030c16");
      skyBrush.fillStyle = base;
      skyBrush.fillRect(0, 0, skyWidth, skyHeight);
      const horizon = skyBrush.createRadialGradient(
        skyWidth * 0.5,
        skyHeight * 0.72,
        0,
        skyWidth * 0.5,
        skyHeight * 0.72,
        skyWidth * 0.64
      );
      horizon.addColorStop(0, "rgba(58,160,168,0.17)");
      horizon.addColorStop(0.55, "rgba(32,104,130,0.06)");
      horizon.addColorStop(1, "rgba(10,32,58,0)");
      skyBrush.fillStyle = horizon;
      skyBrush.fillRect(0, 0, skyWidth, skyHeight);
    }
    return {
      stars,
      ridges,
      buffer,
      bufferContext: buffer.getContext("2d"),
      bufferWidth: buffer.width,
      bufferHeight: buffer.height,
      sky,
      curtains: AURORA_CURTAINS,
      starGlow: makeGlowSprite("213,233,255", 64)
    };
  }

  function drawAurora(context, width, height, time, state) {
    context.save();
    context.drawImage(state.sky, 0, 0, width, height);
    context.restore();

    drawStars(context, width, height, time, state.stars, state.starGlow);

    const brush = state.bufferContext;
    const aw = state.bufferWidth;
    const ah = state.bufferHeight;
    if (brush) {
      brush.setTransform(1, 0, 0, 1, 0, 0);
      brush.globalAlpha = 1;
      brush.globalCompositeOperation = "source-over";
      brush.clearRect(0, 0, aw, ah);
      brush.globalCompositeOperation = "lighter";
      brush.lineCap = "round";
      for (const curtain of state.curtains) {
        brush.lineWidth = curtain.width;
        for (let x = -curtain.width; x <= aw + curtain.width; x += 4.5) {
          const xn = x / aw;
          const wave = Math.sin(
            xn * curtain.freq * TAU + time * curtain.speed * TAU + curtain.phase
          );
          const wave2 = Math.sin(
            xn * curtain.freq * 1.9 * TAU -
              time * curtain.speed * 0.63 * TAU +
              curtain.phase * 1.4
          );
          const wave3 = Math.sin(
            xn * curtain.freq * 0.55 * TAU +
              time * curtain.speed * 0.4 * TAU +
              curtain.phase * 0.7
          );
          const base =
            curtain.base + curtain.amp * (wave * 0.62 + wave2 * 0.24 + wave3 * 0.45);
          const baseY = base * ah;
          const heightFactor =
            curtain.height *
            (0.82 +
              0.18 *
                Math.sin(
                  xn * curtain.freq * 1.4 * TAU -
                    time * curtain.speed * 0.8 * TAU +
                    curtain.phase
                ));
          const topY = baseY - heightFactor * ah;
          const fold =
            0.5 +
            0.5 *
              Math.sin(
                xn * curtain.freq * 5.8 * TAU +
                  time * curtain.speed * 3.2 * TAU +
                  curtain.phase * 1.7
              );
          const ray =
            0.72 +
            0.28 *
              Math.sin(xn * curtain.freq * 16 * TAU - time * 1.1 + curtain.phase * 0.9);
          const intensity =
            curtain.alpha *
            (0.38 + 0.62 * fold) *
            ray *
            (0.48 + 0.52 * Math.pow(0.5 + 0.5 * wave, 0.7));
          const palette = curtain.palette;
          const gradient = brush.createLinearGradient(x, topY, x, baseY);
          gradient.addColorStop(0, "rgba(" + palette[0] + ",0)");
          gradient.addColorStop(0.3, rgba(palette[0], intensity * 0.15));
          gradient.addColorStop(0.62, rgba(palette[1], intensity * 0.42));
          gradient.addColorStop(0.88, rgba(palette[2], intensity * 0.72));
          gradient.addColorStop(1, rgba(palette[3], intensity * 0.94));
          brush.strokeStyle = gradient;
          brush.beginPath();
          brush.moveTo(x, topY);
          brush.lineTo(x, baseY);
          brush.stroke();
        }
      }
    }

    context.save();
    context.globalCompositeOperation = "lighter";
    context.imageSmoothingEnabled = true;
    context.globalAlpha = 0.92;
    context.drawImage(state.buffer, 0, 0, width, height);
    context.restore();

    context.save();
    for (const layer of state.ridges) {
      context.fillStyle = layer.color;
      context.fill(layer.path);
    }
    const mist = context.createLinearGradient(0, height * 0.63, 0, height * 0.83);
    mist.addColorStop(0, "rgba(85,180,185,0)");
    mist.addColorStop(0.5, "rgba(85,180,185,0.075)");
    mist.addColorStop(1, "rgba(85,180,185,0)");
    context.fillStyle = mist;
    context.fillRect(0, height * 0.63, width, height * 0.2);
    context.restore();
  }

  /* ------------------------------------------------------------------ */
  /* 雨夜霓虹                                                            */
  /* ------------------------------------------------------------------ */

  function buildNeonRain(width, height) {
    const rand = mulberry32(0x9e0f11);
    const backdropWidth = Math.max(260, Math.round(width * 0.56));
    const backdropHeight = Math.max(170, Math.round(height * 0.56));
    const backdrop = makeCanvas(backdropWidth, backdropHeight);
    const brush = backdrop.getContext("2d");
    const bw = backdrop.width;
    const bh = backdrop.height;

    const base = brush.createLinearGradient(0, 0, 0, bh);
    base.addColorStop(0, "#050611");
    base.addColorStop(0.42, "#0b0b25");
    base.addColorStop(0.7, "#21102f");
    base.addColorStop(1, "#05050e");
    brush.fillStyle = base;
    brush.fillRect(0, 0, bw, bh);

    // Distant skyline silhouettes give the bokeh lights a sense of depth.
    brush.save();
    brush.fillStyle = "rgba(3,6,17,0.55)";
    let cursor = -bw * 0.03;
    while (cursor < bw) {
      const blockWidth = bw * (0.035 + rand() * 0.075);
      const top = bh * (0.34 + rand() * 0.25);
      brush.fillRect(cursor, top, blockWidth + 1, bh - top);
      if (rand() < 0.34) {
        brush.fillRect(
          cursor + blockWidth * 0.46,
          top - bh * 0.055,
          Math.max(1, blockWidth * 0.035),
          bh * 0.056
        );
      }
      cursor += blockWidth + bw * 0.007;
    }
    brush.restore();

    brush.save();
    brush.globalCompositeOperation = "screen";
    addBlob(brush, bw * 0.5, bh * 0.78, bw * 0.64, bh * 0.17, "117,62,175", 0.14);
    const bakedGlows = [];
    for (let index = 0; index < 24; index += 1) {
      const color = BOKEH_COLORS[Math.floor(rand() * BOKEH_COLORS.length)];
      const x = (0.05 + rand() * 0.9) * bw;
      const y = (0.36 + rand() * 0.35) * bh;
      const radius = bw * (0.026 + rand() * 0.07);
      const alpha = 0.07 + rand() * 0.1;
      addBlob(brush, x, y, radius * 1.9, radius * 1.9, color, alpha * 0.75);
      addBlob(brush, x, y, radius * 0.62, radius * 0.62, color, alpha * 2.1);
      bakedGlows.push({ x, y, radius, color });
    }
    brush.restore();

    // Wet-ground reflections: long, barely visible vertical color trails.
    brush.save();
    brush.globalCompositeOperation = "lighter";
    for (const glow of bakedGlows) {
      const startY = glow.y + glow.radius * 0.5;
      const trail = brush.createLinearGradient(glow.x, startY, glow.x, bh);
      trail.addColorStop(0, rgba(glow.color, 0.11));
      trail.addColorStop(0.55, rgba(glow.color, 0.045));
      trail.addColorStop(1, rgba(glow.color, 0));
      brush.fillStyle = trail;
      brush.fillRect(
        glow.x - glow.radius * 0.34,
        startY,
        glow.radius * 0.68,
        bh - startY
      );
    }
    brush.restore();

    const settle = brush.createLinearGradient(0, bh * 0.7, 0, bh);
    settle.addColorStop(0, "rgba(3,4,12,0)");
    settle.addColorStop(1, "rgba(3,4,12,0.44)");
    brush.fillStyle = settle;
    brush.fillRect(0, bh * 0.7, bw, bh * 0.3);

    const sprites = {};
    for (const color of BOKEH_COLORS) sprites[color] = makeGlowSprite(color);
    const glows = Array.from({ length: 14 }, (_, index) => {
      const color = BOKEH_COLORS[index % BOKEH_COLORS.length];
      return {
        x: 0.06 + rand() * 0.88,
        y: 0.36 + rand() * 0.34,
        r: 0.035 + rand() * 0.075,
        color,
        sprite: sprites[color],
        alpha: 0.1 + rand() * 0.1,
        phase: rand() * TAU,
        speed: 0.35 + rand() * 0.5
      };
    });

    const raindrops = Array.from({ length: 165 }, () => {
      const near = rand() < 0.3;
      return {
        x: -0.02 + rand() * 1.16,
        y0: rand() * 1.25,
        speed: near ? 0.86 + rand() * 0.64 : 0.56 + rand() * 0.44,
        len: near ? 0.035 + rand() * 0.035 : 0.014 + rand() * 0.022,
        alpha: near ? 0.13 + rand() * 0.17 : 0.052 + rand() * 0.11,
        width: near ? 1.05 + rand() * 0.85 : 0.55 + rand() * 0.45,
        slant: -(0.12 + rand() * 0.08),
        color: near ? "205,229,255" : "150,185,255"
      };
    });
    for (const drop of raindrops) {
      drop.style = rgba(drop.color, drop.alpha);
      drop.styleKey = drop.color + "|" + drop.width.toFixed(2);
    }
    const ripples = Array.from({ length: 14 }, () => ({
      x: 0.05 + rand() * 0.9,
      y: 0.8 + rand() * 0.17,
      size: 0.011 + rand() * 0.022,
      cycle: 0.95 + rand() * 1.1,
      phase: rand()
    }));

    return { backdrop, glows, raindrops, ripples };
  }

  function drawNeonRain(context, width, height, time, state) {
    context.save();
    context.imageSmoothingEnabled = true;
    context.drawImage(state.backdrop, 0, 0, width, height);

    context.globalCompositeOperation = "lighter";
    for (const glow of state.glows) {
      const pulse = 0.55 + 0.45 * Math.sin(time * glow.speed + glow.phase);
      const radius = glow.r * Math.min(width, height) * (1.7 + pulse * 0.15);
      const x = glow.x * width + Math.sin(time * glow.speed * 0.4 + glow.phase) * width * 0.004;
      const y = glow.y * height;
      context.globalAlpha = glow.alpha * pulse;
      context.drawImage(glow.sprite, x - radius, y - radius, radius * 2, radius * 2);
    }
    context.globalAlpha = 1;

    context.lineWidth = 1;
    // Ripple alpha is quantised to 1/16 steps so the stroke style can be
    // reused from a tiny lookup table instead of formatting rgba() strings.
    const rippleStyles = [];
    for (const ripple of state.ripples) {
      const progress = ((time / ripple.cycle + ripple.phase) % 1 + 1) % 1;
      const radius = ripple.size * width * (0.45 + progress * 2.5);
      if (radius < 1) continue;
      const bucket = Math.round((1 - progress) * 16);
      let style = rippleStyles[bucket];
      if (!style) {
        style = rgba("175,220,255", (bucket / 16) * 0.27);
        rippleStyles[bucket] = style;
      }
      context.strokeStyle = style;
      context.beginPath();
      context.ellipse(
        ripple.x * width,
        ripple.y * height,
        radius,
        radius * 0.26,
        0,
        0,
        TAU
      );
      context.stroke();
    }

    context.lineCap = "round";
    // Raindrops are grouped by colour/width so many drops share a single
    // stroke call; the style strings are cached once per layer.
    const dropStyles = new Map();
    for (const drop of state.raindrops) {
      const progress = ((drop.y0 + time * drop.speed) % 1.25 + 1.25) % 1.25;
      const normalizedY = progress - 0.1;
      const x = (drop.x + normalizedY * drop.slant) * width;
      const y = normalizedY * height;
      if (x < -60 || x > width + 80 || y < -80 || y > height + 80) continue;
      const tailX = x - drop.slant * width * drop.len;
      const tailY = y - drop.len * height;
      let batch = dropStyles.get(drop.styleKey);
      if (!batch) {
        batch = { style: drop.style, width: drop.width, points: [] };
        dropStyles.set(drop.styleKey, batch);
      }
      batch.points.push(tailX, tailY, x, y);
    }
    for (const batch of dropStyles.values()) {
      context.strokeStyle = batch.style;
      context.lineWidth = batch.width;
      context.beginPath();
      const points = batch.points;
      for (let index = 0; index < points.length; index += 4) {
        context.moveTo(points[index], points[index + 1]);
        context.lineTo(points[index + 2], points[index + 3]);
      }
      context.stroke();
    }
    context.restore();
  }

  const RENDERERS = Object.freeze({
    starfall: { build: buildStarfall, draw: drawStarfall },
    "aurora-live": { build: buildAurora, draw: drawAurora },
    "neon-rain": { build: buildNeonRain, draw: drawNeonRain }
  });

  function createLiveWallpaper(canvas) {
    if (!canvas || typeof canvas.getContext !== "function") return null;
    const context = canvas.getContext("2d", { alpha: false });
    if (!context) return null;
    const motionQuery =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-reduced-motion: reduce)")
        : null;

    let sceneKey = "";
    let sceneState = null;
    let motionRequested = true;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let elapsed = 0;
    let frame = 0;
    let animationFrame = 0;
    let lastDraw = 0;
    let resizeFrame = 0;
    let lastFrameTime = 0;
    const quality = createQualityController(FRAME_INTERVALS);
    const sceneCache = new Map();
    const SCENE_CACHE_LIMIT = 2;
    let batteryRef = null;

    function setStatus(status) {
      canvas.dataset.liveState = status;
    }

    function setDatasetScene() {
      canvas.dataset.liveScene = sceneKey;
      canvas.dataset.liveFrame = String(frame);
    }

    function canPlay() {
      return Boolean(
        sceneKey &&
          sceneState &&
          motionRequested &&
          !(motionQuery && motionQuery.matches) &&
          !document.hidden
      );
    }

    function measure() {
      const rect = canvas.getBoundingClientRect();
      const nextWidth = Math.max(1, Math.round(rect.width || window.innerWidth));
      const nextHeight = Math.max(1, Math.round(rect.height || window.innerHeight));
      const nextDpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      return { nextWidth, nextHeight, nextDpr };
    }

    function drawFrame(time) {
      if (!sceneKey || !sceneState || !RENDERERS[sceneKey]) return;
      const targetWidth = Math.round(width * dpr);
      const targetHeight = Math.round(height * dpr);
      if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
        canvas.width = targetWidth;
        canvas.height = targetHeight;
      }
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.globalAlpha = 1;
      context.globalCompositeOperation = "source-over";
      context.filter = "none";
      RENDERERS[sceneKey].draw(context, width, height, time, sceneState);
      context.setTransform(1, 0, 0, 1, 0, 0);
    }

    function stopLoop() {
      if (animationFrame) cancelAnimationFrame(animationFrame);
      animationFrame = 0;
      lastDraw = 0;
      lastFrameTime = 0;
    }

    function loop(now) {
      animationFrame = 0;
      if (!canPlay()) return;
      if (!lastDraw) {
        lastDraw = now;
        lastFrameTime = now;
      }
      // Measure the real frame cadence and let the quality controller decide
      // whether 30 / 20 / 12fps is appropriate for this device right now.
      if (lastFrameTime) quality.noteFrame(now, lastFrameTime);
      lastFrameTime = now;
      const interval = quality.interval();
      if (now - lastDraw >= interval - 1) {
        const delta = Math.min(0.1, Math.max(0, (now - lastDraw) / 1000));
        lastDraw = now;
        elapsed += delta;
        frame += 1;
        drawFrame(elapsed);
        canvas.dataset.liveFrame = String(frame);
        const qualityLevel = quality.batteryLow && quality.level === "full" ? "medium" : quality.level;
        if (canvas.dataset.liveQuality !== qualityLevel) {
          canvas.dataset.liveQuality = qualityLevel;
        }
      }
      animationFrame = requestAnimationFrame(loop);
    }

    function syncPlayback() {
      if (!sceneKey || !sceneState) {
        stopLoop();
        setStatus("idle");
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
      if (document.hidden) {
        setStatus("paused");
        return;
      }
      drawFrame(elapsed);
      setStatus("static");
    }

    function rebuild() {
      if (!sceneKey || !RENDERERS[sceneKey]) return;
      const size = measure();
      width = size.nextWidth;
      height = size.nextHeight;
      dpr = size.nextDpr;
      sceneState = cachedState(sceneKey, width, height, dpr);
      drawFrame(elapsed);
      canvas.dataset.liveFrame = String(frame);
    }

    function cachedState(key, w, h, dprValue) {
      const keyName = key + "|" + w + "x" + h + "@" + dprValue;
      const hit = sceneCache.get(keyName);
      if (hit) {
        // Refresh recency so the two-slot LRU keeps the scenes in use.
        sceneCache.delete(keyName);
        sceneCache.set(keyName, hit);
        return hit;
      }
      const built = RENDERERS[key].build(w, h);
      sceneCache.set(keyName, built);
      while (sceneCache.size > SCENE_CACHE_LIMIT) {
        sceneCache.delete(sceneCache.keys().next().value);
      }
      return built;
    }

    function setScene(nextKey) {
      const key = nextKey && RENDERERS[nextKey] ? nextKey : "";
      if (key === sceneKey && (key === "" || sceneState)) {
        return;
      }
      stopLoop();
      sceneKey = key;
      sceneState = null;
      elapsed = 0;
      frame = 0;
      quality.reset();
      setDatasetScene();
      if (!key) {
        setStatus("idle");
        return;
      }
      rebuild();
      if (!sceneState) {
        sceneKey = "";
        setDatasetScene();
        setStatus("idle");
        return;
      }
      if (canPlay()) {
        setStatus("playing");
        lastDraw = 0;
        animationFrame = requestAnimationFrame(loop);
      } else {
        drawFrame(elapsed);
        setStatus("static");
      }
    }

    function applyBattery() {
      const low = Boolean(batteryRef && (batteryRef.charging === false || (batteryRef.level ?? 1) <= 0.2));
      quality.setBattery(low);
    }

    function setMotion(enabled) {
      motionRequested = Boolean(enabled);
      syncPlayback();
    }

    function handleVisibility() {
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
        if (size.nextWidth === width && size.nextHeight === height && size.nextDpr === dpr) {
          return;
        }
        width = size.nextWidth;
        height = size.nextHeight;
        dpr = size.nextDpr;
        sceneState = cachedState(sceneKey, width, height, dpr);
        drawFrame(elapsed);
      });
    }

    if (typeof navigator !== "undefined" && typeof navigator.getBattery === "function") {
      navigator.getBattery().then((battery) => {
        batteryRef = battery;
        applyBattery();
        battery.addEventListener("levelchange", applyBattery);
        battery.addEventListener("chargingchange", applyBattery);
      }).catch(() => {});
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

    setDatasetScene();
    setStatus("idle");

    return {
      setScene,
      setMotion,
      getScene: () => sceneKey,
      getState: () => ({
        scene: sceneKey,
        state: canvas.dataset.liveState,
        frame,
        elapsed,
        width,
        height
      }),
      destroy() {
        stopLoop();
        if (resizeFrame) cancelAnimationFrame(resizeFrame);
        sceneCache.clear();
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

  return {
    RENDERER_KEYS: Object.freeze(Object.keys(RENDERERS)),
    FRAME_INTERVALS: Object.freeze({ ...FRAME_INTERVALS }),
    createQualityController: () => createQualityController(FRAME_INTERVALS),
    createLiveWallpaper
  };
});
