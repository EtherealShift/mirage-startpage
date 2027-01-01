// All motion runs locally at an adaptive frame rate and pauses in hidden tabs.
(function (root) {
  "use strict";

  const TAU = Math.PI * 2;
  const FRAME_INTERVALS = Object.freeze({
    full: 1000 / 30,
    medium: 1000 / 22,
    low: 1000 / 14
  });
  const MAX_DPR = 1.5;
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

  // Coordinates refer to the original 1920 × 1080 courtyard. Each small
  // spray grows out of an existing bough. All parts follow the same gust.
  const SPRAYS = [
    [298, 286, 36, -29], [427, 367, -27, -40], [598, 261, -34, -32],
    [662, 465, -12, -47], [830, 375, 42, 15], [1012, 384, 40, -26],
    [1134, 345, -28, 37], [1274, 321, -52, 11], [1454, 475, -35, 25],
    [1580, 341, 42, -27], [1640, 612, 40, -22], [361, 562, -11, -36],
    [514, 647, 13, -41], [706, 634, -36, -32], [907, 622, 15, -29],
    [1235, 569, -32, -40], [1491, 562, 35, -25], [1673, 739, 31, 44]
  ];

  function buildMagnolia() {
    const rand = mulberry32(0x3d1a9e);
    return {
      petals: samples(40, rand).sort((a, b) => a.depth - b.depth),
      pollen: samples(64, rand),
      sprites: [
        makeMagnoliaPetal("#fff5e3", "#ffd6c6", "#b15154", "#fff3d1a6"),
        makeMagnoliaPetal("#ffe8dc", "#eaa69c", "#953f49", "#fff0de88"),
        makeMagnoliaPetal("#ffe0ce", "#d48980", "#873e4a", "#ffeac78f")
      ],
      shade: makeGlowSprite("76, 47, 54", 128),
      glow: makeGlowSprite("255, 239, 191", 128)
    };
  }

  function gust(t, x) {
    const phase = 1.52 * t - x * .005;
    return Math.sin(phase) + .28 * Math.cos(2.45 * phase + t * .71);
  }

  function drawMagnolia(ctx, t, state) {
    ctx.globalAlpha = .11 + .045 * Math.sin(.68 * t);
    ctx.drawImage(state.glow, 424 + 43 * Math.sin(.39 * t), 187, 930, 530);
    // Light and leaf shadows move only on the plaster below the tiled roof.
    for (let i = 0; i < 21; i++) {
      const x = 191 + i * 74;
      if (x > 1100 && x < 1274) continue;
      const wind = gust(t, x);
      ctx.globalAlpha = .15 + .05 * wind;
      ctx.drawImage(i % 3 ? state.shade : state.glow, x - 58 + 23 * wind,
        952 + i % 4 * 16, 114 + 7 * (i % 4), 103);
    }
    ctx.lineCap = "round";
    ctx.strokeStyle = "#513432";
    ctx.lineWidth = 1.85;
    for (const [x, y, dx, dy] of SPRAYS) {
      const wind = gust(t, x);
      const tx = x + dx + 4.8 * wind;
      const ty = y + dy + 2.6 * Math.sin(t * 2 + x);
      ctx.globalAlpha = .78;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + dx * .62, y + dy * .32, tx, ty);
      ctx.stroke();
      ctx.save();
      ctx.translate(tx, ty);
      ctx.rotate(.21 * wind + .7 * Math.sin(x));
      for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.rotate(i * .73 + .08 * Math.sin(3 * t + i + x));
        const size = 15 + 7 * Math.cos(y + i);
        ctx.globalAlpha = .94;
        ctx.drawImage(state.sprites[(x + i) % 3], -size * .5, -size * .81, size, size);
        ctx.restore();
      }
      ctx.fillStyle = "#ffd390";
      ctx.fillRect(-1.6, -2, 3, 2.7);
      ctx.restore();
      ctx.globalAlpha = .14 + .065 * wind;
      ctx.drawImage(state.glow, tx - 61, ty - 53, 122, 106);
    }
    ctx.fillStyle = "#ffeabd";
    for (const p of state.pollen) {
      const age = (p.y + .081 * t) % 1;
      const x = 180 + p.x * 1440 + 150 * age + 20 * Math.sin(t + p.phase);
      const y = 301 + p.depth * 550 - 118 * age + 8 * Math.cos(2 * t + p.phase);
      ctx.globalAlpha = Math.sin(age * Math.PI) * (.41 + .34 * Math.sin(t * 2.1 + p.phase));
      ctx.fillRect(x, y, 2.1, 2.1);
    }
    // Petals detach from the sprays, catch a common breeze and tumble
    // independently. Fade at both ends of the flight to hide the reset.
    for (const p of state.petals) {
      const [x, y, dx, dy] = SPRAYS[Math.floor(p.x * SPRAYS.length)];
      const depth = p.depth ** 2;
      const age = (p.y + t * (.051 + depth * .056)) % 1;
      const wind = gust(t, x);
      const sway = Math.sin(t * (1.14 + depth) + p.phase);
      const roll = Math.cos(t * (2.78 + p.x * 1.43) + p.phase);
      const px = x + dx + wind * (5 + 23 * age) + age * (236 + depth * 185) + 45 * sway * Math.min(1, age * 8);
      const py = y + dy + age * (1135 - y - dy) + sway * 16 * Math.min(1, age * 8);
      const size = 12 + 38 * depth;
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(p.phase + 1.42 * sway + t * (p.y - .5) * 2);
      ctx.scale(.15 + .85 * Math.abs(roll), 1);
      ctx.globalAlpha = (.61 + .36 * p.depth) * Math.min(1, age * 13, (1 - age) * 18);
      ctx.drawImage(state.sprites[Math.floor(3 * p.y)], -size / 2, -size / 2, size, size);
      ctx.restore();
    }
  }

  // One wing, with the hinge at (0, 72). Its mirrored partner has a
  // slightly different projected width when a butterfly banks.
  function makeWing() {
    const wing = makeCanvas(112, 144);
    const ctx = wing.getContext("2d");
    const color = ctx.createLinearGradient(4, 72, 101, 17);
    color.addColorStop(0, "#fffbc2");
    color.addColorStop(.42, "#81f6e0");
    color.addColorStop(.8, "#389bb7");
    color.addColorStop(1, "#162444");
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#0c213a";
    ctx.fillStyle = color;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, 78);
    ctx.bezierCurveTo(9, 24, 71, 14, 105, 5);
    ctx.quadraticCurveTo(100, 53, 58, 72);
    ctx.bezierCurveTo(85, 85, 53, 122, 41, 138);
    ctx.quadraticCurveTo(44, 120, 36, 124);
    ctx.bezierCurveTo(11, 117, 4, 100, 0, 78);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.lineWidth = 1.7;
    ctx.beginPath();
    for (const [x, y] of [[88, 20], [87, 46], [58, 72], [51, 106], [24, 111]]) {
      ctx.moveTo(3, 78);
      ctx.quadraticCurveTo(29, y > 74 ? 88 : 48, x, y);
    }
    ctx.stroke();
    ctx.fillStyle = "#e0fff9";
    for (const [x, y] of [[92, 19], [87, 32], [79, 44], [59, 84], [53, 96], [40, 111]]) {
      ctx.beginPath();
      ctx.ellipse(x, y, 5, 2.7, -.84, 0, TAU);
      ctx.fill();
    }
    return wing;
  }

  function buildButterfly() {
    return {
      wing: makeWing(),
      motes: samples(90, mulberry32(0x7c3e11)),
      gold: makeGlowSprite("255, 223, 138", 96),
      mint: makeGlowSprite("107, 245, 240", 96)
    };
  }

  // Paths stay in the dark corners around the face and across the sleeve.
  const BUTTERFLIES = [
    { x: 303, y: 600, rx: 172, ry: 139, size: .38, phase: 0 },
    { x: 627, y: 892, rx: 162, ry: 90, size: .21, phase: 2.4 },
    { x: 1513, y: 776, rx: 220, ry: 96, size: .33, phase: 4.3 },
    { x: 1674, y: 455, rx: 146, ry: 69, size: .16, phase: 1.1 }
  ];

  function drawButterflies(ctx, t, state) {
    for (const {x, y, rx, ry, size, phase} of BUTTERFLIES) {
      const turn = t * (.54 + size * .6) + phase;
      const beat = t * (16 + 15 * size) + 2.6 * Math.sin(turn * 3) + phase;
      const bank = Math.cos(turn) * .76;
      const px = x + rx * Math.sin(turn) + 21 * Math.sin(3 * turn);
      const py = y + ry * Math.sin(1.7 * turn) + 16 * Math.sin(5 * turn) + 2 * Math.sin(beat);
      const scale = size * (1 + .15 * Math.sin(turn));
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(bank + .16 * Math.sin(turn * 4));
      ctx.scale(scale, scale);
      ctx.globalAlpha = .28 + .11 * Math.sin(beat);
      ctx.drawImage(state.mint, -164, -141, 328, 282);
      ctx.globalAlpha = .93;
      for (let side = -1; side <= 1; side += 2) {
        ctx.save();
        const open = .59 + .4 * Math.cos(beat + side * .16);
        ctx.scale(side * open * (1 + side * bank * .37), 1);
        ctx.drawImage(state.wing, 0, -72, 112, 144);
        ctx.restore();
      }
      ctx.fillStyle = "#132742";
      ctx.beginPath();
      ctx.ellipse(0, 3, 5.1, 27, 0, 0, TAU);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#c3ffec";
      ctx.beginPath();
      ctx.moveTo(-24, -47);
      ctx.quadraticCurveTo(0, -39, 0, -15);
      ctx.quadraticCurveTo(0, -39, 24, -47);
      ctx.stroke();
      ctx.restore();
    }
  }

  // Light travels out along the painted veins from the fingertip and
  // hair ornament. The sparks reflect in both irises.
  const VEINS = [
    [771, 677, 716, 496, 490, 394],
    [769, 683, 677, 629, 571, 578],
    [762, 688, 639, 688, 592, 752],
    [778, 667, 827, 557, 824, 474],
    [1663, 264, 1636, 127, 1742, 10],
    [1663, 264, 1749, 150, 1844, 156]
  ];
  const HIGHLIGHTS = [
    [766, 685, 157], [1661, 245, 128], [1199, 460, 48],
    [870, 429, 32], [411, 402, 57], [445, 838, 74]
  ];

  function drawWingLights(ctx, t, state, pulse) {
    for (const [x, y, r] of HIGHLIGHTS) {
      ctx.globalAlpha = .09 + .31 * pulse;
      ctx.drawImage(state.mint, x - r, y - r, r * 2, r * 2);
    }
    for (const [ax, ay, bx, by, cx, cy] of VEINS) {
      const u = (t * .39 + bx * .016) % 1;
      const v = 1 - u;
      const x = ax * v * v + 2 * bx * u * v + cx * u * u;
      const y = ay * v * v + 2 * by * u * v + cy * u * u;
      ctx.globalAlpha = .4 * Math.sin(Math.PI * u);
      ctx.drawImage(state.mint, x - 57, y - 38, 114, 76);
    }
  }

  function drawButterflyNight(ctx, t, state) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const pulse = .5 + .5 * Math.sin(t * 2.45 + .66 * Math.cos(t * 1.8));
    // The video changes the wing silhouettes and blinks. Keep the glow
    // soft on that layer and reserve exact reflections for the still.
    if (ctx.canvas?.dataset.videoActive === "true") {
      ctx.globalAlpha = .07 + .14 * pulse;
      ctx.drawImage(state.mint, 608, 525, 330, 310);
      ctx.drawImage(state.mint, 1484, 62, 354, 352);
    } else {
      drawWingLights(ctx, t, state, pulse);
    }
    for (const p of state.motes) {
      const age = (p.y + t * (.067 + .072 * p.depth)) % 1;
      const x = (p.x < .53 ? 70 : 470) + p.x * 1430 + (p.x - .5) * age * 230
        + Math.sin(t * .92 + p.phase) * 39;
      const y = 1170 - 1270 * age + 16 * Math.cos(t * 1.62 + p.phase);
      const flicker = .5 + .5 * Math.cos(t * 2.9 + p.phase);
      const size = 4 + p.depth * p.depth * 14;
      ctx.globalAlpha = (.17 + .59 * flicker) * Math.sin(Math.PI * age);
      ctx.drawImage(p.depth > .65 ? state.gold : state.mint, x - size, y - size, size * 2, size * 2);
      ctx.fillStyle = "#d9fff9";
      ctx.beginPath();
      ctx.ellipse(x, y, 1 + size * .13, 1.2, p.phase + t, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    drawButterflies(ctx, t, state);
  }

  // Mirror the CSS background-size: cover crop at the artwork's native
  // aspect ratio so scene details also line up on narrow tile previews.
  function onArtwork(position, draw, artWidth = 1672, artHeight = 941) {
    return (ctx, w, h, time, state) => {
      const scale = Math.max(w / artWidth, h / artHeight);
      ctx.save();
      ctx.translate((w - artWidth * scale) * position, (h - artHeight * scale) / 2);
      ctx.scale(scale, scale);
      draw(ctx, time, state);
      ctx.restore();
    };
  }

  function samples(count, random) {
    return Array.from({ length: count }, () => ({
      x: random(), y: random(), depth: random(), phase: random() * TAU
    }));
  }

  function buildBreeze() {
    const random = mulberry32(1289);
    return {
      birds: samples(9, random), sparkles: samples(138, random),
      stems: samples(64, random), seeds: samples(24, random)
    };
  }

  function drawBreeze(ctx, t, state) {
    // A flock turns into the wind. Each wing hinges at the shoulder.
    for (const p of state.birds) {
      const travel = (p.x + t * (.018 + p.depth * .019)) % 1;
      const x = travel * 1832 - 80;
      const y = 110 + p.y * 262 + Math.sin(t * .53 + p.phase) * 24;
      const size = 5 + p.depth * 15;
      const beat = .32 + .54 * Math.sin(4.2 * t + p.phase) * Math.max(0, Math.cos(t * .84 + p.phase));
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(.15 * Math.sin(t * .89 + p.phase));
      ctx.scale(size, size);
      ctx.fillStyle = "#fbfdff";
      ctx.strokeStyle = "rgba(21,57,104,.46)";
      ctx.lineWidth = .052;
      ctx.beginPath();
      ctx.moveTo(0, .09);
      ctx.quadraticCurveTo(-.35, -beat, -1.06, -beat + .06);
      ctx.quadraticCurveTo(-.6, -beat - .21, 0, -.1);
      ctx.quadraticCurveTo(.38, -beat - .25, 1, -beat);
      ctx.quadraticCurveTo(.47, -beat + .02, 0, .09);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = "#fff";
    for (const p of state.sparkles) {
      const x = 620 + 506 * p.x + 11 * Math.sin(p.phase + t);
      const y = 523 + 172 * p.y + 3 * Math.sin(p.phase + t * 2.6);
      ctx.globalAlpha = Math.pow(.5 + .5 * Math.sin(p.phase + t * (2 + p.depth * 3)), 5);
      const s = (1 + p.depth * 3.6) * (.55 + p.y);
      ctx.fillRect(x - s, y, 2 * s, 1.6);
      if (p.depth > .94) ctx.fillRect(x, y - s * .68, 1.5, 1.36 * s);
    }
    // Seed heads bend with travelling gusts along the near edge of the cliff.
    ctx.globalAlpha = .92;
    ctx.lineCap = "round";
    for (const p of state.stems) {
      const x = p.x * 1672;
      const tip = 860 + p.y * 86 - (x > 1480 ? 95 : 0);
      const sway = 30 + 24 * Math.sin(t * 2.1 + x * .012) + 7 * Math.sin(t * 3.6 + p.phase);
      ctx.strokeStyle = p.depth < .4 ? "#94ae41" : "#cdd967";
      ctx.lineWidth = 1.4 + p.depth * 1.4;
      ctx.beginPath();
      ctx.moveTo(x, 958);
      ctx.quadraticCurveTo(x + 7, tip + 20, x + sway, tip);
      ctx.stroke();
      ctx.strokeStyle = "#ffec9c";
      ctx.beginPath();
      ctx.moveTo(x + sway, tip);
      ctx.lineTo(x + sway + 12, tip - 7);
      ctx.stroke();
    }
    for (const p of state.seeds) {
      const x = 1700 - ((p.x + t * (.025 + .042 * p.depth)) % 1) * 1740;
      const y = 570 + p.y * 380 + 24 * Math.sin(1.6 * t + p.phase);
      ctx.globalAlpha = .46 + .4 * p.depth;
      ctx.beginPath();
      ctx.ellipse(x, y, 2 + 5 * p.depth, 1.6, .9 * Math.cos(2.6 * t + p.phase), 0, TAU);
      ctx.fill();
    }
  }

  function buildLantern() {
    const random = mulberry32(3349);
    const paper = makeCanvas(128, 156);
    const c = paper.getContext("2d");
    const light = c.createLinearGradient(0, 6, 0, 146);
    light.addColorStop(0, "#ff5429");
    light.addColorStop(.62, "#ff9a32");
    light.addColorStop(.95, "#fff6b0");
    c.fillStyle = light;
    c.beginPath();
    c.moveTo(27, 136);
    c.lineTo(9, 28);
    c.quadraticCurveTo(64, -12, 119, 28);
    c.lineTo(101, 136);
    c.quadraticCurveTo(64, 155, 27, 136);
    c.fill();
    c.strokeStyle = "#ffbc60";
    c.lineWidth = 2.6;
    c.stroke();
    c.beginPath();
    c.moveTo(48, 139);
    c.lineTo(35, 18);
    c.moveTo(80, 139);
    c.lineTo(92, 18);
    c.stroke();
    c.fillStyle = "#fff9ce";
    c.beginPath();
    c.ellipse(64, 134, 34, 9, 0, 0, TAU);
    c.fill();
    return {
      lamps: samples(34, random).sort((a,b) => a.depth - b.depth),
      glints: samples(148, random), paper, glow: makeGlowSprite("255, 139, 41", 144)
    };
  }

  function drawLantern(ctx, t, state) {
    for (const p of state.lamps) {
      const z = p.depth ** 3;
      const age = (p.y + t * (.016 + .021 * z)) % 1;
      const x = 340 + 1062 * p.x + 60 * age + 13 * Math.sin(p.phase + .55 * t);
      const y = 623 - 725 * age;
      const size = 5 + 27 * z;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(.12 * Math.sin(.92 * t + p.phase) - .05);
      const alpha = Math.min(1, age * 9);
      ctx.globalAlpha = alpha * (.42 + .12 * Math.sin(3.1 * t + p.phase));
      ctx.drawImage(state.glow, -2.4 * size, -2.2 * size, 4.8 * size, 4.8 * size);
      ctx.globalAlpha = alpha;
      ctx.drawImage(state.paper, -size * .5, -size * .62, size, size * 1.22);
      ctx.restore();
    }
    // Short oscillating reflections follow the banks, leaving the boat untouched.
    ctx.fillStyle = "#ffe092";
    for (const p of state.glints) {
      const bank = p.x < .5 ? 0 : 1;
      const x = (bank ? 1160 : 45) + (p.x % .5) * 896 + 7 * Math.sin(t * 1.8 + p.phase);
      const y = 732 + p.y * (x > 1260 && x < 1470 ? 93 : 184);
      ctx.globalAlpha = .52 * Math.pow(.5 + .5 * Math.cos(t * 3 + p.phase), 2);
      ctx.fillRect(x, y, 4 + 17 * p.depth, 1.7);
    }
    ctx.globalAlpha = .28 + .09 * Math.sin(5 * t) + .06 * Math.cos(13 * t);
    ctx.drawImage(state.glow, 704, 758, 218, 214);
  }

  function buildDrizzle() {
    const random = mulberry32(4873);
    return {
      drops: samples(470, random), puddles: samples(35, random),
      halo: makeGlowSprite("255, 180, 81", 192)
    };
  }

  function drawDrizzle(ctx, t, state) {
    ctx.globalAlpha = .34 + .03 * Math.sin(2.5 * t);
    ctx.drawImage(state.halo, 230, 46, 266, 250);
    ctx.strokeStyle = "#d2e8ff";
    for (const p of state.drops) {
      const y = ((p.y + t * (.52 + .72 * p.depth)) % 1) * 1010 - 42;
      const x = p.x * 1810 - .14 * y;
      // The awning shields the cat and the shop window.
      if (x > 1120 && y > 270 - (x - 1120) * .46 && p.depth < .88) continue;
      const size = 8 + 26 * p.depth;
      ctx.globalAlpha = .09 + .24 * p.depth;
      ctx.lineWidth = .64 + .76 * p.depth;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - .14 * size, y + size);
      ctx.stroke();
    }
    for (const p of state.puddles) {
      const age = (p.phase + t * (1.05 + .53 * p.depth)) % 1;
      const x = 382 - p.y * 293 + p.x * (363 + p.y * 515);
      const y = 715 + p.y * 225;
      const radius = (7 + p.y * 30) * Math.sqrt(age);
      ctx.lineWidth = .7 + p.y;
      ctx.globalAlpha = .66 * (1 - age);
      ctx.beginPath();
      ctx.ellipse(x, y, radius, radius * .145, 0, 0, TAU);
      ctx.stroke();
    }
    // Drops gather at the gutter before accelerating away from it.
    ctx.fillStyle = "#eef9ff";
    ctx.globalAlpha = .76;
    for (const [x,y] of [[1052,193],[1091,326],[1133,334]]) {
      const age = (x + t * .63 + y / 53) % 1;
      ctx.beginPath();
      ctx.ellipse(x, y + 1550 * age * age, 1.6, 2 + age * 9, 0, 0, TAU);
      ctx.fill();
    }
  }


  // Coordinates for these three 16:9 illustrations are quarter-size pixels
  // of the 3840 x 2160 wallpaper. Reuse small pre-rendered glows at every scale.
  function buildPlatform() {
    const rng = mulberry32(6082);
    return {
      swifts: samples(8, rng), rice: samples(115, rng), pollen: samples(26, rng),
      reflections: samples(22, rng), sunlight: makeGlowSprite("255,248,183", 80)
    };
  }

  function drawPlatform(ctx, t, state) {
    // Flocks alternate short bursts of flapping and gliding above the wires.
    ctx.fillStyle = "#293d53";
    for (const [i, p] of state.swifts.entries()) {
      const x = 1100 - (p.x * 120 + (i % 2) * 548 + 172 + t * (30 + (i % 2) * 7)) % 1190;
      const y = 48 + p.y * 74 + (i % 2) * 62 + 11 * Math.sin(p.phase + t * .81);
      const scale = 4 + 4.6 * p.depth;
      const flap = .38 + Math.sin(p.phase + t * 10) * Math.max(0, Math.sin(t * 1.37 + p.phase)) * .8;
      ctx.save();
      ctx.globalAlpha = .54 + p.depth * .36;
      ctx.translate(x,y);
      ctx.rotate(.23 * Math.sin(p.phase + .87 * t));
      ctx.scale(scale,scale);
      ctx.beginPath();
      ctx.moveTo(-1, -flap);
      ctx.quadraticCurveTo(-.4, -.34, 0, -.08);
      ctx.quadraticCurveTo(.4, -.34, 1, -flap);
      ctx.quadraticCurveTo(.42, -.12, 0, .14);
      ctx.quadraticCurveTo(-.42, -.12, -1, -flap);
      ctx.fill();
      ctx.restore();
    }

    // Roots are anchored in the nearest paddy, outside the rail bed.
    ctx.lineCap = "round";
    for (const p of state.rice) {
      const y = 417 + 134 * p.y;
      const x = 751 + 52 * p.y + p.x * 191;
      const size = (5 + 22 * p.y) * (.55 + p.depth);
      const wind = Math.sin(.038 * x + .021 * y - t * 2.25) + .31 * Math.sin(t * 4.4 + p.phase);
      const dx = size * (.26 * wind - .32);
      ctx.globalAlpha = .24 + .42 * p.depth;
      ctx.strokeStyle = p.depth < .35 ? "#527020" : "#afba4d";
      ctx.lineWidth = .6 + .55 * p.y;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.quadraticCurveTo(x + .18 * dx, y - size * .76, x + dx, y - size);
      ctx.stroke();
      ctx.strokeStyle = "#f3df72";
      ctx.beginPath();
      ctx.moveTo(x + dx,y - size);
      ctx.quadraticCurveTo(x + dx - .2 * size, y - 1.12 * size,
        x + dx - .33 * size, y - .95 * size);
      ctx.stroke();
    }
    // Sun glints on the irrigation channel between the paddy and the track.
    for (const p of state.reflections) {
      const y = 413 + p.y * 44;
      const x = 687 - .18 * (y - 413) + (p.x - .5) * 10;
      ctx.globalAlpha = .76 * Math.pow(.5 + .5 * Math.sin(3 * t + p.phase), 3);
      ctx.drawImage(state.sunlight, x - 4, y, 8, 1.7);
    }
    ctx.fillStyle = "#fffbd4";
    for (const p of state.pollen) {
      const x = (p.x * 1020 + t * (19 + p.depth * 24)) % 1020 - 30;
      const y = 298 + p.y * 240 + 11 * Math.sin(t * 1.58 + p.phase);
      ctx.globalAlpha = .32 + .28 * Math.sin(t * 2 + p.phase);
      ctx.beginPath();
      ctx.ellipse(x,y,1 + p.depth * 1.5,.75,.8 * Math.sin(t * 2 + p.phase),0,TAU);
      ctx.fill();
    }
  }

  function buildTorii() {
    const rng = mulberry32(1148);
    return {
      light: makeGlowSprite("255,184,70",128), sun: makeGlowSprite("255,234,168",96),
      flecks: samples(104,rng), fireflies: samples(34,rng),
      lanterns: [[537,272,32],[742,263,40],[232,399,25],[159,374,14],[68,432,29]],
      posts: [[516,417],[560,409],[600,416],[676,410],[701,437],[748,420]]
    };
  }

  function drawTorii(ctx,t,state) {
    ctx.globalAlpha = .12 + .06 * Math.sin(t * .79);
    ctx.drawImage(state.sun,251,177,298,171);
    for (const [x,y,r] of state.lanterns) {
      const flame = .84 + .1 * Math.sin(2.8 * t + x) + .06 * Math.cos(5.2 * t + y);
      ctx.globalAlpha = .4 * flame;
      ctx.drawImage(state.light,x - r,y - r,2 * r,2 * r);
      ctx.globalAlpha = .7 * flame;
      ctx.drawImage(state.sun,x - .25 * r,y - .38 * r,.5 * r,.76 * r);
    }
    // Broken bands of scattered sunlight lengthen toward the viewer.
    for (const p of state.flecks) {
      const x = 395 + (p.x - .5) * (20 + 120 * p.y) + 3 * Math.sin(t * 1.8 + p.phase);
      const y = 333 + 114 * p.y + 1.7 * Math.sin(1.5 * t + p.phase);
      const intensity = .5 + .5 * Math.sin(2.7 * t - .25 * y + p.phase);
      ctx.globalAlpha = .8 * intensity * intensity * (1 - .64 * p.y);
      const w = 4 + p.depth * 16;
      ctx.drawImage(state.sun,x - w / 2,y,w,.95 + 2.7 * p.y);
    }
    ctx.strokeStyle = "#ffe9bb";
    ctx.lineWidth = .68;
    for (const [x,y] of state.posts) {
      for (let i = 0; i < 2; i++) {
        const age = (t * .235 + .5 * i + x / 148) % 1;
        const r = 10 + 27 * age;
        ctx.globalAlpha = .52 * Math.sin(age * Math.PI) * (1 - age);
        ctx.beginPath();
        ctx.ellipse(x,y + 2,r,r * .135,0,.04,3.04);
        ctx.stroke();
      }
    }
    for (const p of state.fireflies) {
      const x = 42 + 886 * p.x + 13 * Math.sin(t * .82 + p.phase);
      const y = 315 + p.y * 188 + 14 * Math.cos(t * .61 + p.phase);
      const r = 3 + p.depth * 7;
      ctx.globalAlpha = Math.pow(.5 + .5 * Math.sin(1.64 * t + p.phase), 2);
      ctx.drawImage(state.light,x-r,y-r,2*r,2*r);
      ctx.fillStyle = "#fffccc";
      ctx.fillRect(x-1,y-1,1.8,1.8);
    }
  }

  function buildStarlight() {
    const rng = mulberry32(3967);
    return {
      blue: makeGlowSprite("162,219,255",64), green: makeGlowSprite("200,249,72",64),
      stars: samples(122,rng), fireflies: samples(47,rng),
      meteors: [[.6,810,3,153],[4.55,439,31,96],[9.8,637,7,177]]
    };
  }

  function drawStarlight(ctx,t,state) {
    ctx.fillStyle = "#f7fcff";
    for (const p of state.stars) {
      const x = 960 * p.x, y = 236 * p.y;
      const flash = Math.pow(.5 + .5 * Math.sin(p.phase + t * (.84 + p.depth * 1.6)), 4);
      const r = .33 + .64 * p.depth;
      ctx.globalAlpha = .13 + flash * .8;
      ctx.fillRect(x-r,y-r,r*2,r*2);
      if (p.depth > .55) {
        ctx.globalAlpha *= .65;
        ctx.drawImage(state.blue,x-7*r,y-7*r,14*r,14*r);
        ctx.fillRect(x-.32,y-3*r,.64,6*r);
        ctx.fillRect(x-3*r,y-.32,6*r,.64);
      }
    }
    // A short luminous head, then a distinct, tapering tail high in the sky.
    for (const [start,x0,y0,length] of state.meteors) {
      const age = (t + 16 - start) % 16 / 1.35;
      if (age >= 1) continue;
      const x = x0 - age * length * 1.8, y = y0 + age * length * .88;
      const tail = Math.min(1,age * 4) * length;
      ctx.globalAlpha = Math.sin(age * Math.PI);
      if (!tail) continue;
      const trail = ctx.createLinearGradient(x,y,x+tail,y-tail*.49);
      trail.addColorStop(0,"#ffffff");
      trail.addColorStop(.24,"#a6dbff9e");
      trail.addColorStop(1,"#9ecaff00");
      ctx.strokeStyle = trail;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(x+tail,y-tail*.49);
      ctx.stroke();
      ctx.drawImage(state.blue,x-5,y-5,10,10);
    }
    ctx.fillStyle = "#f6ffb7";
    for (const p of state.fireflies) {
      const x = 960 * p.x + 18 * Math.sin(t * .61 + p.phase) + 8 * Math.cos(t * 1.24 + p.y * TAU);
      const y = 353 + p.y * 172 + 20 * Math.sin(t * .75 + p.x * TAU);
      const pulse = .5 + .5 * Math.sin(t * (1.25 + .44 * p.depth) + p.phase);
      const r = 3.6 + p.depth * 9;
      ctx.globalAlpha = .59 * pulse * pulse;
      ctx.drawImage(state.green,x-r,y-r,2*r,2*r);
      ctx.globalAlpha = .94 * pulse;
      ctx.beginPath();
      ctx.arc(x,y,.44 + 1.12 * p.depth,0,TAU);
      ctx.fill();
    }
  }

  const DRAWERS = {
    magnolia: onArtwork(.50, drawMagnolia, 1920, 1080),
    "butterfly-night": onArtwork(.72, drawButterflyNight, 1920, 1080),
    breeze: onArtwork(.78, drawBreeze),
    lantern: onArtwork(.50, drawLantern),
    drizzle: onArtwork(.91, drawDrizzle),
    platform: onArtwork(.34, drawPlatform, 960, 540),
    torii: onArtwork(.66, drawTorii, 960, 540),
    starlight: onArtwork(.50, drawStarlight, 960, 540)
  };

  const BUILDERS = {
    magnolia: buildMagnolia,
    "butterfly-night": buildButterfly,
    breeze: buildBreeze,
    lantern: buildLantern,
    drizzle: buildDrizzle,
    platform: buildPlatform,
    torii: buildTorii,
    starlight: buildStarlight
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
    hasEffect
  };

  if (typeof module === "object" && module.exports) {
    module.exports = api;
  } else {
    root.MirageAnimeFx = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : this);
