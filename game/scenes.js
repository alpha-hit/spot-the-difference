"use strict";
/* Moth & Moonlight — five hand-drawn twin scenes.
   Every scene is drawn twice by the same code: variant 0 (original) and
   variant 1 (twin). The ONLY differences between the two renders are the
   conditional branches keyed to `v`, and each one has a matching entry in
   that scene's `diffs` list (centre + click radius + field-note label).
   Decorative randomness uses a seeded generator, re-seeded per render, so
   stars / leaves / snow land identically on both panels. Animation time
   `t` is shared by both panels, so motion can never fake a difference. */

const W = 640, H = 480;

function rng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}
function circ(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); if (fill) { c.fillStyle = fill; c.fill(); } }
function ell(c, x, y, rx, ry, rot, fill) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2);
  if (fill) { c.fillStyle = fill; c.fill(); }
}
function line(c, x1, y1, x2, y2, stroke, width) {
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
  c.strokeStyle = stroke; c.lineWidth = width || 2; c.lineCap = "round"; c.stroke();
}
function poly(c, pts, fill) {
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); }
}
function grad(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [o, col] of stops) g.addColorStop(o, col);
  return g;
}
function star4(c, x, y, r, fill) {
  poly(c, [[x, y - r], [x + r * .28, y - r * .28], [x + r, y], [x + r * .28, y + r * .28],
           [x, y + r], [x - r * .28, y + r * .28], [x - r, y], [x - r * .28, y - r * .28]], fill);
}
function glow(c, x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, "rgba(0,0,0,0)");
  c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
}
function leaf(c, x, y, len, ang, fill) {
  c.save(); c.translate(x, y); c.rotate(ang);
  c.beginPath(); c.moveTo(0, 0);
  c.quadraticCurveTo(len * .5, -len * .32, len, 0);
  c.quadraticCurveTo(len * .5, len * .32, 0, 0);
  c.fillStyle = fill; c.fill();
  line(c, 2, 0, len - 3, 0, "rgba(0,0,0,.25)", 1.4);
  c.restore();
}
function flower(c, x, y, r, petal, centre) {
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    ell(c, x + Math.cos(a) * r * .75, y + Math.sin(a) * r * .75, r * .62, r * .4, a, petal);
  }
  circ(c, x, y, r * .42, centre);
}
function moth(c, x, y, s, wing, spot, flap) {
  const f = Math.sin(flap) * .35;
  c.save(); c.translate(x, y);
  for (const side of [-1, 1]) {
    c.save(); c.scale(side, 1); c.rotate(-.5 - f);
    ell(c, s * .85, -s * .25, s * .95, s * .55, -.45, wing);
    ell(c, s * .7, s * .45, s * .7, s * .42, .5, wing);
    circ(c, s * 1.05, -s * .45, s * .2, spot);
    circ(c, s * .62, s * .5, s * .13, spot);
    c.restore();
  }
  ell(c, 0, 0, s * .22, s * .85, 0, "#4a3418");
  circ(c, 0, -s * .95, s * .3, "#4a3418");
  line(c, -2, -s * 1.1, -s * .7, -s * 1.7, "#4a3418", 2);
  line(c, 2, -s * 1.1, s * .7, -s * 1.7, "#4a3418", 2);
  circ(c, -s * .72, -s * 1.72, 3, spot); circ(c, s * .72, -s * 1.72, 3, spot);
  c.restore();
}
function potPlant(c, x, y, s, potCol, leafCol, seed) {
  const r = rng(seed);
  poly(c, [[x - 26 * s, y], [x + 26 * s, y], [x + 19 * s, y + 40 * s], [x - 19 * s, y + 40 * s]], potCol);
  rr(c, x - 29 * s, y - 8 * s, 58 * s, 12 * s, 4 * s); c.fillStyle = potCol; c.fill();
  c.fillStyle = "rgba(255,255,255,.18)"; c.fillRect(x - 29 * s, y - 8 * s, 58 * s, 4 * s);
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (r() - .5) * 1.9;
    leaf(c, x, y - 6 * s, (42 + r() * 34) * s, a, i % 2 ? leafCol : "#2e7d4f");
  }
}
function skyStars(c, seed, n, maxY, alpha) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = r() * maxY, s = .8 + r() * 1.9;
    c.globalAlpha = (alpha || .9) * (.35 + r() * .65);
    if (r() > .86) star4(c, x, y, s * 2.6, "#fff6d8"); else circ(c, x, y, s, "#fff6d8");
  }
  c.globalAlpha = 1;
}
function moon(c, x, y, r, full) {
  glow(c, x, y, r * 3.1, "rgba(255,240,190,.35)");
  circ(c, x, y, r, "#f7e8b8");
  circ(c, x - r * .35, y - r * .2, r * .16, "#e8d49a");
  circ(c, x + r * .3, y + r * .38, r * .12, "#e8d49a");
  circ(c, x + r * .45, y - r * .45, r * .09, "#e8d49a");
  if (!full) { /* crescent: bite taken out of the right side */
    c.save(); c.globalCompositeOperation = "destination-out";
    c.beginPath(); c.arc(x + r * .62, y - r * .28, r * .86, 0, Math.PI * 2); c.fill(); c.restore();
  }
}
function crescentOver(c, x, y, r, skyCol) {
  glow(c, x, y, r * 3.1, "rgba(255,240,190,.32)");
  circ(c, x, y, r, "#f7e8b8");
  circ(c, x + r * .55, y - r * .3, r * .84, skyCol);
}

/* ================= Scene 1 — The Moth Conservatory (7) ================= */
function drawConservatory(c, v, t) {
  c.fillStyle = grad(c, 0, 0, 0, H, [[0, "#1b2a52"], [.55, "#274b5e"], [1, "#17352c"]]);
  c.fillRect(0, 0, W, H);
  skyStars(c, 11, 70, 210, .8);
  /* DIFF: moon is a crescent in the original, full in the twin */
  if (v === 0) crescentOver(c, 552, 72, 30, "#1e3159"); else moon(c, 552, 72, 30, true);
  /* glass dome */
  c.strokeStyle = "rgba(180,230,220,.5)"; c.lineWidth = 3;
  c.beginPath(); c.arc(320, 470, 430, Math.PI, Math.PI * 2); c.stroke();
  c.lineWidth = 1.6; c.strokeStyle = "rgba(180,230,220,.28)";
  for (const rad of [340, 255, 172]) { c.beginPath(); c.arc(320, 470, rad, Math.PI, Math.PI * 2); c.stroke(); }
  for (let i = 0; i <= 8; i++) {
    const a = Math.PI + i / 8 * Math.PI;
    line(c, 320 + Math.cos(a) * 90, 470 + Math.sin(a) * 90, 320 + Math.cos(a) * 430, 470 + Math.sin(a) * 430, "rgba(180,230,220,.22)", 1.6);
  }
  circ(c, 320, 42, 9, "#f2c14e"); line(c, 320, 42, 320, 66, "#f2c14e", 3);
  /* hanging lanterns — DIFF: middle lantern is lit / dark */
  const lanterns = [[128, 118, true], [320, 108, v === 0], [478, 128, true]];
  for (const [x, y, lit] of lanterns) {
    line(c, x, y - 62, x, y - 16, "#0f1c26", 2.5);
    if (lit) glow(c, x, y, 58, "rgba(255,190,80,.5)");
    rr(c, x - 15, y - 17, 30, 36, 9); c.fillStyle = lit ? "#ffd98a" : "#3c4a55"; c.fill();
    c.strokeStyle = "#10222c"; c.lineWidth = 2.4; c.stroke();
    line(c, x - 15, y - 2, x + 15, y - 2, "#10222c", 2);
    poly(c, [[x - 18, y - 17], [x + 18, y - 17], [x, y - 30]], "#17303c");
  }
  /* distant foliage silhouettes */
  const r1 = rng(21);
  for (let i = 0; i < 26; i++) leaf(c, r1() * W, 300 + r1() * 60, 46 + r1() * 50, -Math.PI / 2 + (r1() - .5) * 1.6, "rgba(16,58,44,.75)");
  /* floor + stone path */
  c.fillStyle = grad(c, 0, 372, 0, H, [[0, "#1f5c40"], [1, "#123524"]]); c.fillRect(0, 372, W, H - 372);
  poly(c, [[268, 480], [308, 388], [340, 388], [392, 480]], "#8a7a5c");
  const r2 = rng(31);
  for (let i = 0; i < 7; i++) ell(c, 292 + r2() * 70, 398 + i * 12, 20 - i, 6, 0, i % 2 ? "#9c8a68" : "#7c6c50");
  /* fountain centre-back */
  ell(c, 324, 382, 62, 15, 0, "#3f6d7a"); ell(c, 324, 378, 54, 12, 0, "#7fd4e8");
  rr(c, 316, 336, 16, 42, 6); c.fillStyle = "#4d8090"; c.fill();
  ell(c, 324, 336, 30, 8, 0, "#5d93a5");
  for (let i = -2; i <= 2; i++) {
    c.strokeStyle = "rgba(190,240,255,.8)"; c.lineWidth = 2;
    c.beginPath(); c.moveTo(324, 322);
    c.quadraticCurveTo(324 + i * 16, 300, 324 + i * 24, 372); c.stroke();
  }
  circ(c, 324, 318, 6, "#bfefff");
  /* big hero moth — DIFF: gold wings / teal wings */
  glow(c, 152, 196, 84, "rgba(255,210,110,.28)");
  moth(c, 152, 200 + Math.sin(t * 1.6) * 5, 34, v === 0 ? "#f2c14e" : "#3fc9b8", v === 0 ? "#7a4a12" : "#0f4a44", t * 7);
  moth(c, 452, 210 + Math.cos(t * 1.3) * 6, 17, "#e8a2c0", "#6b2a4a", t * 9 + 2);
  moth(c, 540, 268 + Math.sin(t * 1.9 + 1) * 5, 13, "#b8c8ff", "#33427a", t * 8);
  /* shelves of pots, left */
  rr(c, 28, 300, 150, 10, 4); c.fillStyle = "#5a4028"; c.fill();
  potPlant(c, 62, 262, .62, "#b85c38", "#35a05e", 41);
  potPlant(c, 122, 258, .72, "#2e7d8c", "#3fae6a", 42);
  /* DIFF: scarlet bloom present / only a bud */
  line(c, 104, 392, 104, 362, "#2e7d4f", 4);
  leaf(c, 104, 384, 30, -.5, "#35a05e"); leaf(c, 104, 388, 26, Math.PI + .5, "#2e7d4f");
  if (v === 0) flower(c, 104, 354, 17, "#ff5d73", "#ffd166");
  else { ell(c, 104, 356, 8, 13, 0, "#7fae5a"); poly(c, [[96, 362], [112, 362], [104, 346]], "#5c8a42"); }
  flower(c, 56, 408, 12, "#c99aff", "#fff2b8"); flower(c, 150, 420, 11, "#ffb35c", "#7a3a12");
  flower(c, 196, 396, 10, "#ff8fb3", "#fff2b8");
  /* DIFF: striped pot / spotted pot */
  potPlant(c, 248, 404, 1.05, "#c96f3a", "#35a05e", 43);
  if (v === 0) { c.fillStyle = "#ffe8c8"; c.fillRect(226, 420, 44, 6); c.fillRect(229, 434, 38, 6); }
  else { circ(c, 238, 422, 4.5, "#ffe8c8"); circ(c, 256, 430, 4.5, "#ffe8c8"); circ(c, 244, 440, 4, "#ffe8c8"); }
  potPlant(c, 428, 410, .95, "#3a6ea8", "#2e9e62", 44);
  potPlant(c, 596, 396, .8, "#8c4a7d", "#35a05e", 45);
  /* DIFF: butterfly resting on the big leaf / gone */
  leaf(c, 408, 330, 74, -.35, "#2e8a55"); leaf(c, 408, 336, 64, .25, "#25734a");
  if (v === 0) {
    c.save(); c.translate(458, 302); c.rotate(-.3);
    ell(c, -13, -8, 16, 10, -.7, "#ff9f43"); ell(c, 13, -8, 16, 10, .7, "#ff9f43");
    ell(c, -10, 7, 12, 8, .6, "#e87f2e"); ell(c, 10, 7, 12, 8, -.6, "#e87f2e");
    circ(c, -15, -11, 3.4, "#40260a"); circ(c, 15, -11, 3.4, "#40260a");
    ell(c, 0, 0, 3.4, 13, 0, "#40260a"); c.restore();
  }
  /* DIFF: watering can teal / rose */
  const can = v === 0 ? "#2ea8a0" : "#e86a92";
  rr(c, 492, 392, 56, 44, 9); c.fillStyle = can; c.fill();
  poly(c, [[492, 402], [458, 380], [452, 392], [492, 420]], can);
  circ(c, 450, 384, 10, can);
  c.strokeStyle = can; c.lineWidth = 7;
  c.beginPath(); c.arc(520, 392, 24, Math.PI, Math.PI * 2); c.stroke();
  c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(500, 398, 10, 32);
  /* fireflies + foreground leaves */
  const r3 = rng(51);
  for (let i = 0; i < 22; i++) {
    const x = r3() * W, y = 180 + r3() * 240, ph = r3() * 9;
    c.globalAlpha = .35 + .6 * Math.abs(Math.sin(t * 1.4 + ph));
    glow(c, x, y + Math.sin(t + ph) * 4, 11, "rgba(255,230,140,.8)");
    circ(c, x, y + Math.sin(t + ph) * 4, 2.2, "#fff3b0");
  }
  c.globalAlpha = 1;
  const r4 = rng(61);
  for (let i = 0; i < 12; i++) leaf(c, r4() * W, 486, 60 + r4() * 60, -Math.PI / 2 + (r4() - .5) * 1.3, "rgba(10,42,30,.9)");
}

/* ================= Scene 2 — The Astronomer's Rooftop (8) ================= */
function drawRooftop(c, v, t) {
  c.fillStyle = grad(c, 0, 0, 0, H, [[0, "#131a3e"], [.6, "#2a2a5e"], [1, "#4a3060"]]);
  c.fillRect(0, 0, W, H);
  skyStars(c, 71, 130, 300, 1);
  moon(c, 96, 78, 34, true);
  /* DIFF: ringed planet / bare planet */
  glow(c, 512, 92, 52, "rgba(190,170,255,.35)");
  circ(c, 512, 92, 24, "#c9a8e8");
  c.save(); c.beginPath(); c.arc(512, 92, 24, 0, Math.PI * 2); c.clip();
  c.fillStyle = "#b18fd8"; c.fillRect(488, 84, 48, 7); c.fillRect(488, 100, 48, 6); c.restore();
  if (v === 0) {
    c.strokeStyle = "#ffe29a"; c.lineWidth = 5;
    c.beginPath(); c.ellipse(512, 96, 44, 12, -.32, 0, Math.PI * 2); c.stroke();
  }
  /* DIFF: constellation gains a fifth star */
  const cons = [[238, 66], [282, 96], [326, 74], [366, 112]];
  for (let i = 0; i < cons.length - 1; i++) line(c, cons[i][0], cons[i][1], cons[i + 1][0], cons[i + 1][1], "rgba(160,200,255,.55)", 1.6);
  for (const [x, y] of cons) star4(c, x, y, 8, "#cfe6ff");
  if (v === 1) { line(c, 366, 112, 404, 88, "rgba(160,200,255,.55)", 1.6); star4(c, 404, 88, 8, "#cfe6ff"); }
  /* far rooftops + lit windows */
  const roofs = [[0, 318, 150], [128, 292, 130], [396, 300, 140], [516, 322, 124]];
  const rw = rng(81);
  for (const [x, y, w] of roofs) {
    c.fillStyle = "#1d1c3d"; c.fillRect(x, y, w, H - y);
    poly(c, [[x - 6, y], [x + w / 2, y - 34], [x + w + 6, y]], "#26224d");
    for (let wy = y + 18; wy < H - 22; wy += 34)
      for (let wx = x + 14; wx < x + w - 18; wx += 32)
        if (rw() > .45) { c.fillStyle = rw() > .3 ? "#ffd98a" : "#9fd8ff"; c.fillRect(wx, wy, 15, 20); }
  }
  /* clock tower, right — DIFF: pennant gold / teal */
  c.fillStyle = "#2c2852"; c.fillRect(548, 196, 62, 180);
  poly(c, [[540, 198], [579, 138], [618, 198]], "#3a3468");
  line(c, 579, 138, 579, 108, "#0f0e28", 3);
  poly(c, [[579, 108], [579, 128], [612, 118]], v === 0 ? "#f2c14e" : "#3fc9b8");
  circ(c, 579, 238, 23, "#f4ecd8"); circ(c, 579, 238, 23, null);
  c.strokeStyle = "#171430"; c.lineWidth = 3; c.beginPath(); c.arc(579, 238, 23, 0, Math.PI * 2); c.stroke();
  line(c, 579, 238, 579, 222, "#171430", 3.4); line(c, 579, 238, 592, 244, "#171430", 3);
  /* main roof */
  poly(c, [[0, 480], [0, 398], [210, 344], [470, 344], [640, 404], [640, 480]], "#33264a");
  c.strokeStyle = "rgba(0,0,0,.3)"; c.lineWidth = 2;
  for (let i = 0; i < 9; i++) line(c, 30 + i * 8, 410 + i * 8, 610 - i * 6, 416 + i * 8, "rgba(0,0,0,.22)", 2);
  rr(c, 196, 340, 288, 12, 5); c.fillStyle = "#4a3670"; c.fill();
  /* chimney + smoke — DIFF: three smoke rings / two */
  c.fillStyle = "#6b3a3a"; c.fillRect(88, 300, 46, 86);
  c.fillStyle = "#7d4747"; c.fillRect(82, 292, 58, 14);
  c.strokeStyle = "rgba(0,0,0,.25)"; c.lineWidth = 1.6;
  for (let y = 318; y < 382; y += 16) line(c, 88, y, 134, y, "rgba(0,0,0,.25)", 1.6);
  const rings = v === 0 ? 3 : 2;
  for (let i = 0; i < rings; i++) {
    const y = 272 - i * 30 - Math.sin(t * 1.2 + i) * 3, x = 111 + i * 13;
    c.strokeStyle = "rgba(230,230,245,.75)"; c.lineWidth = 5 - i;
    c.beginPath(); c.arc(x, y, 11 + i * 5, 0, Math.PI * 2); c.stroke();
  }
  /* telescope — DIFF: brass tube / violet tube */
  const tube = v === 0 ? "#c9973f" : "#8a6ee0";
  c.save(); c.translate(322, 300); c.rotate(-.62);
  rr(c, -16, -108, 32, 128, 9); c.fillStyle = tube; c.fill();
  c.fillStyle = "rgba(255,255,255,.35)"; c.fillRect(-11, -104, 7, 118);
  rr(c, -20, -122, 40, 20, 6); c.fillStyle = "#2c2852"; c.fill();
  circ(c, 0, -112, 11, "#bfeaff");
  rr(c, -10, 18, 20, 26, 5); c.fillStyle = "#2c2852"; c.fill();
  c.restore();
  line(c, 322, 318, 282, 392, "#1d1836", 7); line(c, 322, 318, 364, 392, "#1d1836", 7);
  line(c, 322, 318, 322, 394, "#1d1836", 7); circ(c, 322, 314, 11, "#f2c14e");
  /* astronomer silhouette with chart */
  circ(c, 428, 306, 15, "#191233");
  poly(c, [[410, 322], [448, 322], [456, 394], [402, 394]], "#221a45");
  poly(c, [[402, 292], [456, 292], [428, 268]], "#2e2260"); /* pointed hat */
  circ(c, 428, 266, 5, "#f2c14e");
  rr(c, 438, 330, 52, 38, 4); c.fillStyle = "#f4ecd8"; c.fill();
  star4(c, 456, 346, 6, "#8a6ee0"); star4(c, 474, 356, 5, "#c9973f");
  line(c, 446, 340, 482, 340, "#b8a888", 1.6); line(c, 446, 360, 476, 360, "#b8a888", 1.6);
  /* laundry line — DIFF: middle shirt rose / sky */
  line(c, 452, 216, 548, 202, "rgba(230,230,245,.6)", 2);
  const shirts = [["#57d9c5", 466], [v === 0 ? "#ff7d9c" : "#6ab8ff", 496], ["#ffd166", 524]];
  for (const [col, x] of shirts) {
    const y = 216 - (x - 452) * .145;
    poly(c, [[x - 13, y], [x + 13, y], [x + 17, y + 14], [x + 9, y + 17], [x + 9, y + 36], [x - 9, y + 36], [x - 9, y + 17], [x - 17, y + 14]], col);
  }
  /* cat on the ridge — DIFF: ginger patch present / plain black */
  c.save(); c.translate(196, 330);
  ell(c, 0, 0, 27, 15, 0, "#14102a");
  circ(c, 24, -13, 13, "#14102a");
  poly(c, [[15, -22], [19, -34], [25, -23]], "#14102a");
  poly(c, [[27, -24], [34, -34], [36, -21]], "#14102a");
  if (v === 0) ell(c, -6, -6, 13, 8, -.3, "#e8873a");
  circ(c, 28, -15, 2.6, "#8be26e"); circ(c, 34, -15, 2.6, "#8be26e");
  c.strokeStyle = "#14102a"; c.lineWidth = 6; c.lineCap = "round";
  c.beginPath(); c.moveTo(-26, 2); c.quadraticCurveTo(-46, -6, -42, -30 + Math.sin(t * 2) * 4); c.stroke();
  c.restore();
  /* DIFF: one dormer window lit / dark */
  rr(c, 128, 396, 54, 62, 6); c.fillStyle = "#241b45"; c.fill();
  poly(c, [[122, 398], [155, 372], [188, 398]], "#372a63");
  rr(c, 140, 406, 30, 40, 4); c.fillStyle = v === 0 ? "#ffd98a" : "#191433"; c.fill();
  line(c, 155, 406, 155, 446, "#241b45", 3); line(c, 140, 426, 170, 426, "#241b45", 3);
  if (v === 0) glow(c, 155, 426, 46, "rgba(255,200,100,.4)");
  /* crates, globe, books on roof */
  rr(c, 486, 392, 58, 44, 5); c.fillStyle = "#6b4a2c"; c.fill();
  line(c, 486, 392, 544, 436, "#54381f", 4); line(c, 544, 392, 486, 436, "#54381f", 4);
  circ(c, 516, 372, 21, "#3a7ca8");
  ell(c, 508, 364, 9, 6, .5, "#57b06e"); ell(c, 526, 380, 8, 5, -.4, "#57b06e");
  line(c, 516, 393, 516, 402, "#2c2852", 5);
  const bookCols = ["#c94f6d", "#3a7ca8", "#57b06e"];
  bookCols.forEach((col, i) => { rr(c, 56 + i * 4, 440 - i * 15, 64 - i * 9, 14, 3); c.fillStyle = col; c.fill(); });
  /* shooting star, shared timing */
  const ph = (t % 7) / 7;
  if (ph < .16) {
    const sx = 120 + ph * 2600, sy = 60 + ph * 900;
    line(c, sx, sy, sx - 52, sy - 18, "rgba(255,246,216,.9)", 3);
    star4(c, sx, sy, 7, "#fff6d8");
  }
}

/* ================= Scene 3 — The Deep-Sea Reading Room (9) ================= */
function drawReadingRoom(c, v, t) {
  c.fillStyle = grad(c, 0, 0, 0, H, [[0, "#274b5e"], [1, "#17323f"]]);
  c.fillRect(0, 0, W, H);
  c.strokeStyle = "rgba(255,255,255,.06)"; c.lineWidth = 2;
  for (let x = 0; x < W; x += 64) line(c, x, 0, x, 392, "rgba(255,255,255,.06)", 2);
  /* floor boards */
  c.fillStyle = "#4a3421"; c.fillRect(0, 392, W, 88);
  for (let x = -40; x < W; x += 72) line(c, x, 480, x + 60, 392, "rgba(0,0,0,.35)", 3);
  line(c, 0, 392, W, 392, "#2e2013", 4);
  /* portholes */
  function porthole(x, y, r, drawInside) {
    circ(c, x, y, r + 13, "#8a6a35");
    circ(c, x, y, r + 7, "#c9973f");
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      circ(c, x + Math.cos(a) * (r + 10), y + Math.sin(a) * (r + 10), 3, "#5e471f");
    }
    c.save(); c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.clip();
    c.fillStyle = grad(c, x, y - r, x, y + r, [[0, "#1d6e8c"], [1, "#0d3d5e"]]);
    c.fillRect(x - r, y - r, r * 2, r * 2);
    const rb = rng(x);
    for (let i = 0; i < 14; i++) {
      const bx = x - r + rb() * r * 2, by = y + r - ((rb() * r * 2 + t * 14) % (r * 2));
      c.strokeStyle = "rgba(200,240,255,.55)"; c.lineWidth = 1.4;
      c.beginPath(); c.arc(bx, by, 2 + rb() * 3.4, 0, Math.PI * 2); c.stroke();
    }
    drawInside();
    c.fillStyle = "rgba(255,255,255,.13)";
    poly(c, [[x - r * .7, y + r], [x - r * .1, y - r], [x + r * .25, y - r], [x - r * .35, y + r]], "rgba(255,255,255,.10)");
    c.restore();
  }
  function fish(x, y, s, col, flip) {
    c.save(); c.translate(x, y); c.scale(flip ? -1 : 1, 1);
    ell(c, 0, 0, 22 * s, 11 * s, 0, col);
    poly(c, [[-20 * s, 0], [-34 * s, -12 * s], [-34 * s, 12 * s]], col);
    poly(c, [[-2 * s, -9 * s], [8 * s, -18 * s], [12 * s, -8 * s]], col);
    circ(c, 13 * s, -3 * s, 3 * s, "#10222c");
    c.strokeStyle = "rgba(0,0,0,.3)"; c.lineWidth = 2 * s;
    c.beginPath(); c.arc(6 * s, 0, 8 * s, -1, 1); c.stroke();
    c.restore();
  }
  /* DIFF: big fish orange / violet */
  porthole(118, 128, 74, () => {
    fish(104 + Math.sin(t * .8) * 8, 118, 1.15, v === 0 ? "#ff9f43" : "#9a7fe0", false);
    fish(150, 162, .62, "#57d9c5", true);
    leaf(c, 66, 196, 44, -Math.PI / 2 + .3, "#2e9e7a"); leaf(c, 84, 200, 36, -Math.PI / 2 - .3, "#35b58a");
    flower(c, 168, 188, 10, "#ff8fb3", "#ffd166");
  });
  /* DIFF: turtle spots present / plain shell */
  porthole(508, 116, 64, () => {
    c.save(); c.translate(508 + Math.sin(t * .6) * 6, 122);
    ell(c, -34, 14, 16, 7, .7, "#3f9e6e"); ell(c, 30, 16, 16, 7, -.7, "#3f9e6e");
    ell(c, 0, 0, 40, 27, 0, "#2e7d55");
    ell(c, 0, -3, 31, 20, 0, "#3f9e6e");
    if (v === 0) { circ(c, -14, -8, 6, "#f2d38a"); circ(c, 10, -12, 5, "#f2d38a"); circ(c, 2, 6, 5.4, "#f2d38a"); circ(c, -20, 8, 4.4, "#f2d38a"); }
    circ(c, 46, -6, 11, "#57b57e"); circ(c, 50, -9, 2.4, "#10222c");
    c.restore();
    fish(462, 66, .55, "#ffd166", false);
  });
  /* bookshelf centre — DIFF: one spine scarlet / teal */
  rr(c, 238, 66, 176, 252, 8); c.fillStyle = "#3d2a18"; c.fill();
  const spineCols = ["#c94f6d", "#3a7ca8", "#57b06e", "#e8a13a", "#8a6ee0", "#d96c47", "#3fae9e", "#b85c8c"];
  const rs = rng(91);
  for (let shelf = 0; shelf < 3; shelf++) {
    const y = 92 + shelf * 78;
    let x = 252;
    while (x < 392) {
      const bw = 13 + rs() * 9, bh = 52 + rs() * 14;
      let col = spineCols[Math.floor(rs() * spineCols.length)];
      if (shelf === 1 && x > 312 && x < 340) col = v === 0 ? "#e33e3e" : "#1fa8a0";
      rr(c, x, y + 62 - bh, bw, bh, 2); c.fillStyle = col; c.fill();
      c.fillStyle = "rgba(255,240,200,.75)"; c.fillRect(x + 2, y + 70 - bh, bw - 4, 3);
      x += bw + 3;
    }
    c.fillStyle = "#54381f"; c.fillRect(246, y + 62, 160, 8);
  }
  /* DIFF: wall clock shows 4:00 / 7:00 */
  circ(c, 326, 40, 26, "#f4ecd8");
  c.strokeStyle = "#8a6a35"; c.lineWidth = 5; c.beginPath(); c.arc(326, 40, 26, 0, Math.PI * 2); c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    circ(c, 326 + Math.sin(a) * 20, 40 - Math.cos(a) * 20, 1.8, "#5e471f");
  }
  const hourA = (v === 0 ? 4 : 7) / 12 * Math.PI * 2;
  line(c, 326, 40, 326 + Math.sin(hourA) * 13, 40 - Math.cos(hourA) * 13, "#33241a", 4);
  line(c, 326, 40, 326, 24, "#33241a", 3); circ(c, 326, 40, 3.4, "#c94f6d");
  /* armchair + reader cat */
  rr(c, 66, 286, 128, 96, 26); c.fillStyle = "#7d3a5e"; c.fill();
  rr(c, 84, 262, 92, 74, 24); c.fillStyle = "#8f4670"; c.fill();
  rr(c, 52, 318, 34, 66, 15); c.fillStyle = "#7d3a5e"; c.fill();
  rr(c, 174, 318, 34, 66, 15); c.fillStyle = "#7d3a5e"; c.fill();
  rr(c, 92, 344, 76, 26, 10); c.fillStyle = "#a85888"; c.fill();
  ell(c, 130, 338, 30, 16, 0, "#e8e0d0"); circ(c, 156, 326, 13, "#e8e0d0");
  poly(c, [[147, 318], [150, 306], [156, 317]], "#e8e0d0");
  poly(c, [[159, 316], [165, 305], [167, 318]], "#e8e0d0");
  ell(c, 118, 332, 12, 7, -.3, "#c9973f");
  line(c, 152, 328, 158, 328, "#33241a", 2); /* closed happy eye */
  /* side table, teapot — DIFF: steam curls / none */
  rr(c, 228, 348, 84, 10, 4); c.fillStyle = "#54381f"; c.fill();
  line(c, 240, 358, 234, 404, "#54381f", 6); line(c, 300, 358, 306, 404, "#54381f", 6);
  ell(c, 262, 332, 24, 17, 0, "#3fae9e");
  poly(c, [[240, 330], [222, 318], [226, 308], [244, 322]], "#3fae9e");
  c.strokeStyle = "#2e8578"; c.lineWidth = 5;
  c.beginPath(); c.arc(288, 330, 12, -1.2, 1.2); c.stroke();
  circ(c, 262, 313, 5, "#f2c14e");
  if (v === 0) {
    c.strokeStyle = "rgba(240,250,255,.85)"; c.lineWidth = 3; c.lineCap = "round";
    for (const dx of [-8, 6]) {
      c.beginPath(); c.moveTo(262 + dx, 300);
      c.bezierCurveTo(254 + dx, 286, 272 + dx, 278, 262 + dx, 262); c.stroke();
    }
  }
  rr(c, 292, 334, 17, 13, 3); c.fillStyle = "#f4ecd8"; c.fill();
  /* floor lamp — DIFF: shade amber / mint */
  line(c, 452, 404, 452, 300, "#33241a", 6);
  ell(c, 452, 406, 26, 7, 0, "#33241a");
  glow(c, 452, 272, 78, "rgba(255,205,110,.42)");
  poly(c, [[424, 300], [480, 300], [466, 248], [438, 248]], v === 0 ? "#f2a541" : "#7fe0c3");
  c.fillStyle = "rgba(255,255,255,.3)"; c.fillRect(442, 252, 8, 44);
  /* octopus librarian, right — DIFF: holding a cup / holding a book */
  c.save(); c.translate(556, 330);
  for (let i = 0; i < 5; i++) {
    const x = -36 + i * 18;
    c.strokeStyle = "#c96aa8"; c.lineWidth = 11; c.lineCap = "round";
    c.beginPath(); c.moveTo(x * .6, 34);
    c.quadraticCurveTo(x, 58, x + (i % 2 ? 12 : -12), 70); c.stroke();
  }
  ell(c, 0, 0, 42, 46, 0, "#d97fb5");
  ell(c, -14, -26, 14, 10, -.5, "rgba(255,255,255,.35)");
  circ(c, -15, -4, 6, "#2c1830"); circ(c, 15, -4, 6, "#2c1830");
  circ(c, -13, -6, 2, "#fff"); circ(c, 17, -6, 2, "#fff");
  ell(c, -27, 9, 8, 5, 0, "rgba(255,120,160,.7)"); ell(c, 27, 9, 8, 5, 0, "rgba(255,120,160,.7)");
  c.strokeStyle = "#8c3a6e"; c.lineWidth = 3;
  c.beginPath(); c.arc(0, 8, 9, .25, Math.PI - .25); c.stroke();
  circ(c, 0, -48, 7, "#f2c14e"); star4(c, 0, -58, 8, "#ffd166");
  c.strokeStyle = "#c96aa8"; c.lineWidth = 10;
  c.beginPath(); c.moveTo(-38, 14); c.quadraticCurveTo(-62, 2, -58, -22); c.stroke();
  if (v === 0) { rr(c, -72, -40, 26, 19, 4); c.fillStyle = "#f4ecd8"; c.fill(); c.fillStyle = "#c94f6d"; c.fillRect(-72, -40, 26, 6); }
  else {
    c.save(); c.translate(-60, -32); c.rotate(-.25);
    rr(c, -16, -13, 32, 26, 3); c.fillStyle = "#3a7ca8"; c.fill();
    c.fillStyle = "#f4ecd8"; c.fillRect(-13, -10, 26, 20);
    line(c, 0, -10, 0, 10, "#b8a888", 2); c.restore();
  }
  c.restore();
  /* rug — DIFF: star medallion / ring medallion */
  ell(c, 320, 442, 196, 34, 0, "#5e2f4e");
  ell(c, 320, 442, 172, 27, 0, "#7d3a5e");
  ell(c, 320, 442, 140, 20, 0, "#5e2f4e");
  if (v === 0) star4(c, 320, 442, 17, "#f2c14e");
  else { c.strokeStyle = "#f2c14e"; c.lineWidth = 5; c.beginPath(); c.ellipse(320, 442, 24, 11, 0, 0, Math.PI * 2); c.stroke(); }
  for (const dx of [-120, -70, 70, 120]) circ(c, 320 + dx, 442, 4, "#f2c14e");
  /* DIFF: plant bloom pink / no bloom, extra leaf */
  potPlant(c, 40, 404, .8, "#2e7d8c", "#35a05e", 95);
  if (v === 0) flower(c, 40, 338, 13, "#ff8fb3", "#ffd166");
  else leaf(c, 40, 352, 40, -Math.PI / 2, "#3fae6a");
  /* hanging bulb string */
  c.strokeStyle = "rgba(20,30,40,.7)"; c.lineWidth = 2;
  c.beginPath(); c.moveTo(0, 18); c.quadraticCurveTo(320, 62, 640, 14); c.stroke();
  for (let i = 0; i < 9; i++) {
    const x = 40 + i * 70, y = 26 + Math.sin(i / 8 * Math.PI) * 22;
    glow(c, x, y + 8, 20, "rgba(255,210,120,.5)");
    circ(c, x, y + 8, 5.5, "#ffd98a");
  }
}

/* ================= Scene 4 — The Clockmaker's Workshop (10) ================= */
function drawWorkshop(c, v, t) {
  c.fillStyle = grad(c, 0, 0, 0, H, [[0, "#4a3421"], [.7, "#5e422a"], [1, "#3a2817"]]);
  c.fillRect(0, 0, W, H);
  c.strokeStyle = "rgba(0,0,0,.22)"; c.lineWidth = 2;
  for (let y = 44; y < 400; y += 44) line(c, 0, y, W, y, "rgba(0,0,0,.20)", 2);
  c.fillStyle = "#2e2013"; c.fillRect(0, 404, W, 76);
  for (let x = 0; x < W; x += 86) line(c, x, 404, x - 30, 480, "rgba(0,0,0,.4)", 3);
  /* window with night sky, left */
  rr(c, 36, 52, 132, 168, 10); c.fillStyle = "#1b2a52"; c.fill();
  c.save(); rr(c, 36, 52, 132, 168, 10); c.clip();
  skyStars(c, 101, 34, 200, .9);
  crescentOver(c, 128, 96, 20, "#1b2a52");
  poly(c, [[20, 220], [70, 168], [116, 220]], "#141c38");
  poly(c, [[84, 220], [140, 156], [196, 220]], "#10162e");
  c.restore();
  c.strokeStyle = "#2e2013"; c.lineWidth = 7; rr(c, 36, 52, 132, 168, 10); c.stroke();
  line(c, 102, 52, 102, 220, "#2e2013", 5); line(c, 36, 136, 168, 136, "#2e2013", 5);
  /* gears on the wall — DIFF: small gear present / missing */
  function gear(x, y, r, teeth, col, ang) {
    c.save(); c.translate(x, y); c.rotate(ang);
    c.fillStyle = col;
    for (let i = 0; i < teeth; i++) {
      c.save(); c.rotate(i / teeth * Math.PI * 2);
      c.fillRect(-r * .13, -r * 1.18, r * .26, r * .34); c.restore();
    }
    circ(c, 0, 0, r, col);
    circ(c, 0, 0, r * .62, "#4a3421");
    for (let i = 0; i < 4; i++) {
      c.save(); c.rotate(i / 4 * Math.PI * 2 + .4);
      c.fillStyle = col; c.fillRect(-r * .11, -r * .62, r * .22, r * .62); c.restore();
    }
    circ(c, 0, 0, r * .2, "#f2c14e");
    c.restore();
  }
  gear(252, 108, 44, 12, "#c9973f", t * .25);
  gear(330, 76, 30, 10, "#a8763a", -t * .37);
  if (v === 0) gear(316, 150, 21, 9, "#d9ab55", t * .5);
  else circ(c, 316, 150, 5, "#2e2013"); /* empty peg */
  /* grandfather clock — DIFF: pendulum bob round gold / heart rose */
  rr(c, 452, 40, 104, 364, 12); c.fillStyle = "#3d2817"; c.fill();
  rr(c, 462, 50, 84, 344, 9); c.fillStyle = "#54381f"; c.fill();
  circ(c, 504, 116, 40, "#f4ecd8");
  c.strokeStyle = "#c9973f"; c.lineWidth = 6; c.beginPath(); c.arc(504, 116, 40, 0, Math.PI * 2); c.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    circ(c, 504 + Math.sin(a) * 32, 116 - Math.cos(a) * 32, 2.6, "#5e471f");
  }
  /* DIFF: hands at 10:10 / 2:50 (classic clock-face flip) */
  const ha = (v === 0 ? 10.17 : 2.83) / 12 * Math.PI * 2;
  const ma = (v === 0 ? 10 : 50) / 60 * Math.PI * 2;
  line(c, 504, 116, 504 + Math.sin(ha) * 21, 116 - Math.cos(ha) * 21, "#33241a", 5);
  line(c, 504, 116, 504 + Math.sin(ma) * 31, 116 - Math.cos(ma) * 31, "#33241a", 3.6);
  circ(c, 504, 116, 4.4, "#c94f6d");
  rr(c, 476, 172, 56, 168, 8); c.fillStyle = "rgba(160,210,230,.16)"; c.fill();
  c.strokeStyle = "#2e2013"; c.lineWidth = 3; rr(c, 476, 172, 56, 168, 8); c.stroke();
  const swing = Math.sin(t * 2.2) * 17;
  line(c, 504, 182, 504 + swing, 300, "#c9973f", 4);
  if (v === 0) { circ(c, 504 + swing, 312, 17, "#f2c14e"); circ(c, 498 + swing, 306, 5, "#ffe29a"); }
  else {
    c.save(); c.translate(504 + swing, 312); c.fillStyle = "#ff7d9c";
    c.beginPath(); c.moveTo(0, 15);
    c.bezierCurveTo(-24, -2, -13, -20, 0, -8);
    c.bezierCurveTo(13, -20, 24, -2, 0, 15); c.fill(); c.restore();
  }
  rr(c, 466, 356, 76, 34, 6); c.fillStyle = "#3d2817"; c.fill();
  circ(c, 504, 373, 5, "#f2c14e");
  /* wall clocks row — DIFF: middle clock square / round */
  function wallClock(x, y, r, square) {
    if (square) { rr(c, x - r, y - r, r * 2, r * 2, 8); c.fillStyle = "#f4ecd8"; c.fill(); c.strokeStyle = "#8a6a35"; c.lineWidth = 5; c.stroke(); }
    else { circ(c, x, y, r, "#f4ecd8"); c.strokeStyle = "#8a6a35"; c.lineWidth = 5; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke(); }
    line(c, x, y, x, y - r * .62, "#33241a", 3.4);
    line(c, x, y, x + r * .5, y + r * .3, "#33241a", 3);
    circ(c, x, y, 3.4, "#33241a");
  }
  wallClock(216, 228, 27, false);
  wallClock(292, 222, 27, v === 0);
  wallClock(368, 228, 27, false);
  /* owl on a perch — DIFF: eyes open / asleep */
  line(c, 392, 150, 440, 150, "#2e2013", 6);
  c.save(); c.translate(416, 112);
  ell(c, 0, 8, 24, 30, 0, "#7a5a3a");
  ell(c, 0, 16, 15, 20, 0, "#e8d8b8");
  poly(c, [[-20, -16], [-12, -32], [-4, -18]], "#7a5a3a");
  poly(c, [[20, -16], [12, -32], [4, -18]], "#7a5a3a");
  circ(c, -10, -10, 9.5, "#f4ecd8"); circ(c, 10, -10, 9.5, "#f4ecd8");
  if (v === 0) { circ(c, -10, -10, 4.6, "#241708"); circ(c, 10, -10, 4.6, "#241708"); circ(c, -8.4, -12, 1.6, "#fff"); circ(c, 11.6, -12, 1.6, "#fff"); }
  else {
    c.strokeStyle = "#241708"; c.lineWidth = 2.6; c.lineCap = "round";
    c.beginPath(); c.arc(-10, -12, 5.4, .3, Math.PI - .3); c.stroke();
    c.beginPath(); c.arc(10, -12, 5.4, .3, Math.PI - .3); c.stroke();
    c.fillStyle = "#bfeaff"; c.font = "bold 17px Georgia"; c.fillText("z", 24, -26);
    c.font = "bold 12px Georgia"; c.fillText("z", 34, -38);
  }
  poly(c, [[-5, 0], [5, 0], [0, 8]], "#e8a13a");
  ell(c, -24, 10, 8, 19, .35, "#65482c"); ell(c, 24, 10, 8, 19, -.35, "#65482c");
  line(c, -9, 38, -9, 44, "#e8a13a", 3.4); line(c, 9, 38, 9, 44, "#e8a13a", 3.4);
  c.restore();
  /* workbench */
  rr(c, 52, 348, 372, 18, 6); c.fillStyle = "#6b4a2c"; c.fill();
  c.fillStyle = "rgba(255,255,255,.14)"; c.fillRect(52, 348, 372, 5);
  rr(c, 68, 366, 20, 58, 5); c.fillStyle = "#54381f"; c.fill();
  rr(c, 388, 366, 20, 58, 5); c.fillStyle = "#54381f"; c.fill();
  rr(c, 96, 376, 120, 38, 6); c.fillStyle = "#4a3421"; c.fill();
  circ(c, 156, 395, 5, "#f2c14e");
  rr(c, 252, 376, 120, 38, 6); c.fillStyle = "#4a3421"; c.fill();
  circ(c, 312, 395, 5, "#f2c14e");
  /* blueprint on bench — DIFF: circled gear sketch / star sketch */
  c.save(); c.translate(150, 326); c.rotate(-.05);
  rr(c, -62, -24, 124, 48, 4); c.fillStyle = "#2a4a7d"; c.fill();
  c.strokeStyle = "rgba(200,225,255,.9)"; c.lineWidth = 2;
  c.beginPath(); c.arc(-30, 0, 16, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.arc(-30, 0, 7, 0, Math.PI * 2); c.stroke();
  if (v === 0) { c.strokeStyle = "#ffd166"; c.lineWidth = 2.6; c.beginPath(); c.arc(-30, 0, 21, 0, Math.PI * 2); c.stroke(); }
  else star4(c, 26, 0, 15, "#ffd166");
  line(c, 2, -13, 52, -13, "rgba(200,225,255,.8)", 2);
  line(c, 2, -3, 44, -3, "rgba(200,225,255,.8)", 2);
  line(c, 2, 7, 50, 7, "rgba(200,225,255,.8)", 2);
  c.restore();
  /* hourglass — DIFF: most sand up top / most below */
  c.save(); c.translate(262, 308);
  rr(c, -19, -42, 38, 8, 3); c.fillStyle = "#3d2817"; c.fill();
  rr(c, -19, 34, 38, 8, 3); c.fillStyle = "#3d2817"; c.fill();
  poly(c, [[-15, -34], [15, -34], [3, -2], [-3, -2]], "rgba(190,225,240,.35)");
  poly(c, [[-3, 2], [3, 2], [15, 34], [-15, 34]], "rgba(190,225,240,.35)");
  if (v === 0) { poly(c, [[-13, -32], [13, -32], [4, -6], [-4, -6]], "#f2c14e"); poly(c, [[-7, 32], [7, 32], [0, 24]], "#f2c14e"); }
  else { poly(c, [[-8, -32], [8, -32], [3, -16], [-3, -16]], "#f2c14e"); poly(c, [[-13, 32], [13, 32], [0, 12]], "#f2c14e"); }
  line(c, 0, -4, 0, 22, "#f2c14e", 2);
  c.restore();
  /* candles — DIFF: both lit / one snuffed with smoke */
  function candle(x, lit) {
    rr(c, x - 9, 312, 18, 36, 4); c.fillStyle = "#f0e2c4"; c.fill();
    ell(c, x, 312, 9, 3.6, 0, "#fff6e0");
    if (lit) {
      glow(c, x, 296, 40, "rgba(255,190,90,.55)");
      ell(c, x, 297 + Math.sin(t * 9 + x) * 1.2, 5.4, 10, 0, "#ffb35c");
      ell(c, x, 300, 2.8, 5.6, 0, "#fff0b8");
    } else {
      c.strokeStyle = "rgba(220,220,235,.8)"; c.lineWidth = 2.6; c.lineCap = "round";
      c.beginPath(); c.moveTo(x, 306); c.bezierCurveTo(x - 7, 292, x + 8, 284, x, 268); c.stroke();
    }
  }
  candle(330, true); candle(362, v === 0);
  /* jar of screws — DIFF: contents gold / silver */
  rr(c, 392, 296, 40, 52, 8); c.fillStyle = "rgba(190,225,240,.28)"; c.fill();
  c.strokeStyle = "rgba(220,245,255,.7)"; c.lineWidth = 2.4; rr(c, 392, 296, 40, 52, 8); c.stroke();
  rr(c, 390, 288, 44, 11, 4); c.fillStyle = "#8a6a35"; c.fill();
  const rj = rng(111);
  for (let i = 0; i < 16; i++) circ(c, 400 + rj() * 24, 318 + rj() * 24, 3.6, v === 0 ? "#f2c14e" : "#cfd8e2");
  /* hanging keys — DIFF: middle key brass / copper-green */
  const keyCols = ["#c9973f", v === 0 ? "#f2c14e" : "#3fae8c", "#a8763a"];
  keyCols.forEach((col, i) => {
    const x = 196 + i * 34;
    line(c, x, 268, x, 288, "#2e2013", 2.4);
    c.strokeStyle = col; c.lineWidth = 4.4;
    c.beginPath(); c.arc(x, 297, 8, 0, Math.PI * 2); c.stroke();
    line(c, x, 305, x, 330, col, 4.4);
    line(c, x, 322, x + 9, 322, col, 4);
    line(c, x, 330, x + 8, 330, col, 4);
  });
  /* tools + mug + sleeping cat under bench */
  line(c, 84, 342, 122, 330, "#9aa8b8", 5); circ(c, 80, 343, 7, "#9aa8b8");
  rr(c, 44, 318, 24, 30, 5); c.fillStyle = "#c94f6d"; c.fill();
  c.strokeStyle = "#c94f6d"; c.lineWidth = 4.4;
  c.beginPath(); c.arc(70, 333, 9, -1.2, 1.2); c.stroke();
  ell(c, 574, 448, 46, 20, 0, "#33241a");
  ell(c, 574, 442, 38, 17, 0, "#8a7a68");
  circ(c, 606, 436, 15, "#8a7a68");
  poly(c, [[597, 426], [600, 414], [606, 425]], "#8a7a68");
  poly(c, [[609, 424], [615, 413], [617, 426]], "#8a7a68");
  line(c, 601, 437, 608, 437, "#33241a", 2.2);
  /* DIFF: bell on the shelf gold / silver */
  rr(c, 566, 246, 64, 9, 4); c.fillStyle = "#54381f"; c.fill();
  const bell = v === 0 ? "#f2c14e" : "#cfd8e2";
  c.save(); c.translate(598, 246);
  poly(c, [[-17, 0], [-11, -26], [11, -26], [17, 0]], bell);
  ell(c, 0, 1, 18, 5, 0, bell);
  circ(c, 0, -31, 5.4, bell); circ(c, 0, 7, 5, "#8a6a35");
  c.restore();
  potPlant(c, 96, 404, .62, "#2e7d8c", "#35a05e", 121);
}

/* ================= Scene 5 — The Alpine Night Train (11) ================= */
function drawNightTrain(c, v, t) {
  c.fillStyle = grad(c, 0, 0, 0, H, [[0, "#0e1638"], [.55, "#1d2a5e"], [1, "#2c3a6e"]]);
  c.fillRect(0, 0, W, H);
  skyStars(c, 131, 150, 260, 1);
  /* DIFF: aurora green-gold / violet-rose */
  const aur = v === 0 ? ["rgba(87,255,170,.5)", "rgba(87,217,197,.28)"] : ["rgba(196,120,255,.5)", "rgba(255,125,190,.28)"];
  for (let band = 0; band < 2; band++) {
    c.beginPath();
    for (let x = 0; x <= W; x += 16) {
      const y = 58 + band * 34 + Math.sin(x / 130 + t * .5 + band * 1.7) * 17;
      if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    for (let x = W; x >= 0; x -= 16) {
      const y = 118 + band * 34 + Math.sin(x / 130 + t * .5 + band * 1.7) * 17;
      c.lineTo(x, y);
    }
    c.closePath(); c.fillStyle = aur[band]; c.fill();
  }
  /* DIFF: moon full / crescent */
  if (v === 0) moon(c, 566, 76, 27, true); else crescentOver(c, 566, 76, 27, "#141e48");
  /* mountains */
  function mountain(pts, snowY) {
    poly(c, pts, "#2c3a6e");
    const peak = pts[1];
    poly(c, [[peak[0] - 34, snowY], [peak[0], peak[1]], [peak[0] + 36, snowY],
             [peak[0] + 14, snowY - 12], [peak[0], snowY + 2], [peak[0] - 16, snowY - 10]], "#eef4ff");
  }
  mountain([[-20, 330], [120, 150], [270, 330]], 196);
  mountain([[170, 330], [330, 128], [500, 330]], 182);
  mountain([[420, 330], [548, 176], [670, 330]], 218);
  /* pine forest */
  function pine(x, y, s, col) {
    c.fillStyle = "#3a2817"; c.fillRect(x - 3 * s, y - 14 * s, 6 * s, 16 * s);
    for (let i = 0; i < 3; i++) {
      const w = (34 - i * 8) * s, yy = y - 12 * s - i * 22 * s;
      poly(c, [[x - w, yy], [x + w, yy], [x, yy - 34 * s]], col || "#17452f");
      poly(c, [[x - w * .55, yy - 16 * s], [x + w * .55, yy - 16 * s], [x, yy - 34 * s]], "rgba(238,244,255,.75)");
    }
  }
  const rp = rng(141);
  for (let i = 0; i < 15; i++) pine(14 + i * 44 + rp() * 16, 352 + rp() * 16, .62 + rp() * .5, i % 2 ? "#17452f" : "#1d5539");
  /* snow ground + tracks */
  c.fillStyle = grad(c, 0, 348, 0, H, [[0, "#dfe9fa"], [1, "#b9cbe8"]]);
  c.fillRect(0, 348, W, H - 348);
  line(c, 0, 438, W, 438, "#5a6a8a", 4); line(c, 0, 452, W, 452, "#5a6a8a", 4);
  for (let x = 6; x < W; x += 34) line(c, x, 432, x - 5, 458, "#6b4a2c", 6);
  /* station sign — DIFF: owl perched / absent */
  line(c, 52, 348, 52, 258, "#3a2817", 7);
  rr(c, 8, 228, 96, 34, 7); c.fillStyle = "#274b5e"; c.fill();
  c.strokeStyle = "#f2c14e"; c.lineWidth = 2.4; rr(c, 8, 228, 96, 34, 7); c.stroke();
  c.fillStyle = "#f4ecd8"; c.font = "bold 16px Georgia"; c.textAlign = "center";
  c.fillText("MOTHWICK", 56, 250); c.textAlign = "left";
  if (v === 0) {
    c.save(); c.translate(88, 208);
    ell(c, 0, 6, 15, 18, 0, "#7a5a3a"); ell(c, 0, 11, 9, 12, 0, "#e8d8b8");
    poly(c, [[-12, -8], [-7, -19], [-2, -9]], "#7a5a3a");
    poly(c, [[12, -8], [7, -19], [2, -9]], "#7a5a3a");
    circ(c, -6, -4, 5.6, "#f4ecd8"); circ(c, 6, -4, 5.6, "#f4ecd8");
    circ(c, -6, -4, 2.8, "#241708"); circ(c, 6, -4, 2.8, "#241708");
    poly(c, [[-3, 2], [3, 2], [0, 7]], "#e8a13a");
    c.restore();
  }
  /* signal post — DIFF: green / red */
  line(c, 606, 420, 606, 322, "#2c3448", 7);
  rr(c, 590, 286, 32, 52, 8); c.fillStyle = "#1d2438"; c.fill();
  circ(c, 606, 300, 8.5, v === 0 ? "#3d4a63" : "#ff5252");
  circ(c, 606, 324, 8.5, v === 0 ? "#4ade80" : "#3d4a63");
  glow(c, 606, v === 0 ? 324 : 300, 30, v === 0 ? "rgba(74,222,128,.55)" : "rgba(255,82,82,.55)");
  /* train: locomotive + two carriages */
  function wheel(x, y, r) {
    circ(c, x, y, r, "#1d2438"); circ(c, x, y, r * .62, "#8a3a4a"); circ(c, x, y, r * .24, "#f2c14e");
    for (let i = 0; i < 4; i++) {
      const a = i / 4 * Math.PI + t * 0; /* parked at the station */
      line(c, x - Math.cos(a) * r * .6, y - Math.sin(a) * r * .6, x + Math.cos(a) * r * .6, y + Math.sin(a) * r * .6, "#5e2432", 3.4);
    }
  }
  /* carriages */
  function carriage(x, col, wreath) {
    rr(c, x, 330, 168, 82, 12); c.fillStyle = col; c.fill();
    rr(c, x - 4, 318, 176, 20, 9); c.fillStyle = "#eef4ff"; c.fill();
    c.fillStyle = "rgba(255,255,255,.22)"; c.fillRect(x, 330, 168, 9);
    for (let i = 0; i < 4; i++) {
      const wx = x + 16 + i * 40;
      rr(c, wx, 346, 30, 36, 6); c.fillStyle = "#ffd98a"; c.fill();
      glow(c, wx + 15, 364, 26, "rgba(255,205,110,.35)");
      line(c, wx + 15, 346, wx + 15, 382, "rgba(90,60,20,.55)", 2.4);
    }
    if (wreath) {
      c.strokeStyle = "#2e7d4f"; c.lineWidth = 7;
      c.beginPath(); c.arc(x + 84, 396, 13, 0, Math.PI * 2); c.stroke();
      circ(c, x + 74, 388, 3.4, "#ff5d73"); circ(c, x + 94, 388, 3.4, "#ff5d73"); circ(c, x + 84, 408, 3.4, "#ffd166");
    }
    wheel(x + 34, 424, 17); wheel(x + 134, 424, 17);
  }
  carriage(118, "#7d3a5e", v === 1); /* DIFF: wreath on first carriage in twin only */
  carriage(300, "#2e6e8c", false);
  /* passenger silhouettes — DIFF: bobble hat / flat cap in window 2 */
  circ(c, 215, 366, 9, "#4a2c3a"); ell(c, 215, 382, 12, 8, 0, "#4a2c3a");
  if (v === 0) {
    c.fillStyle = "#ff5d73"; c.beginPath(); c.arc(215, 360, 10, Math.PI, Math.PI * 2); c.fill();
    circ(c, 215, 348, 4.6, "#fff");
  } else { rr(c, 203, 352, 25, 7, 3); c.fillStyle = "#3a5a8c"; c.fill(); }
  circ(c, 375, 366, 9, "#2c3a4a"); ell(c, 375, 382, 12, 8, 0, "#2c3a4a");
  circ(c, 435, 366, 8, "#3a2c4a"); ell(c, 435, 382, 11, 8, 0, "#3a2c4a");
  /* DIFF: curtain half-drawn in last window / open */
  if (v === 1) { c.fillStyle = "#c94f6d"; c.fillRect(436, 346, 16, 36); c.fillStyle = "rgba(255,255,255,.25)"; c.fillRect(440, 346, 3, 36); }
  /* locomotive */
  rr(c, 478, 348, 118, 64, 12); c.fillStyle = "#274b5e"; c.fill();
  rr(c, 478, 306, 52, 52, 9); c.fillStyle = "#1d3a4a"; c.fill();
  rr(c, 486, 316, 36, 32, 6); c.fillStyle = "#ffd98a"; c.fill();
  circ(c, 504, 334, 8, "#4a2c3a"); ell(c, 504, 348, 11, 7, 0, "#4a2c3a");
  rr(c, 472, 296, 64, 14, 6); c.fillStyle = "#eef4ff"; c.fill();
  poly(c, [[544, 348], [576, 348], [566, 310], [552, 310]], "#1d3a4a"); /* chimney */
  ell(c, 559, 308, 15, 6, 0, "#101c26");
  for (let i = 0; i < 3; i++) {
    const y = 288 - i * 24 - Math.sin(t * 1.5 + i * 2) * 3;
    c.globalAlpha = .75 - i * .2;
    circ(c, 560 + i * 12, y, 11 + i * 6, "#eef4ff");
  }
  c.globalAlpha = 1;
  /* DIFF: headlamp beam on / off */
  circ(c, 592, 378, 10, v === 0 ? "#ffe29a" : "#5a6a8a");
  if (v === 0) {
    glow(c, 596, 378, 44, "rgba(255,226,154,.6)");
    poly(c, [[596, 368], [640, 348], [640, 416], [596, 388]], "rgba(255,226,154,.20)");
  }
  c.fillStyle = "#f2c14e"; c.font = "bold 21px Georgia"; c.fillText("7", 552, 396);
  wheel(508, 424, 19); wheel(562, 424, 15);
  /* snowman — DIFF: scarf rose / teal */
  circ(c, 66, 424, 26, "#f6faff"); circ(c, 66, 386, 18, "#f6faff"); circ(c, 66, 358, 13, "#f6faff");
  circ(c, 61, 355, 2.2, "#1d2438"); circ(c, 71, 355, 2.2, "#1d2438");
  poly(c, [[66, 359], [84, 362], [66, 364]], "#ff9f43");
  circ(c, 66, 382, 2.6, "#1d2438"); circ(c, 66, 394, 2.6, "#1d2438");
  const scarf = v === 0 ? "#ff5d73" : "#2ea8a0";
  rr(c, 52, 366, 28, 9, 4); c.fillStyle = scarf; c.fill();
  rr(c, 72, 372, 9, 24, 4); c.fillStyle = scarf; c.fill();
  line(c, 48, 388, 26, 368, "#5a3a1f", 4); line(c, 84, 388, 104, 366, "#5a3a1f", 4);
  /* DIFF: suitcase on platform tan / plum */
  rr(c, 150, 452, 52, 30, 6); c.fillStyle = v === 0 ? "#c9973f" : "#8c4a7d"; c.fill();
  line(c, 150, 467, 202, 467, "rgba(0,0,0,.35)", 3);
  c.strokeStyle = "#3a2817"; c.lineWidth = 4;
  c.beginPath(); c.arc(176, 452, 11, Math.PI, Math.PI * 2); c.stroke();
  star4(c, 164, 467, 6, "#f4ecd8");
  /* DIFF: star topper on the big pine / none */
  pine(574, 372, 1.05, "#17452f");
  if (v === 0) { glow(c, 574, 282, 30, "rgba(255,210,100,.6)"); star4(c, 574, 282, 13, "#ffd166"); }
  /* falling snow, shared */
  const rn = rng(151);
  c.fillStyle = "rgba(255,255,255,.9)";
  for (let i = 0; i < 90; i++) {
    const x = (rn() * W + t * 9 * (0.4 + rn())) % W;
    const y = (rn() * H + t * 26 * (0.5 + rn())) % H;
    circ(c, x, y, 1.1 + rn() * 1.9, "rgba(255,255,255,.85)");
  }
}

const SCENES = [
  {
    name: "The Moth Conservatory", left: "West glasshouse", right: "East glasshouse",
    time: 100, draw: drawConservatory,
    intro: "Seven things changed between the twin glasshouses. The great moth knows — but she is not telling.",
    diffs: [
      { x: 552, y: 72, r: 46, label: "The moon filled out — crescent became full" },
      { x: 152, y: 200, r: 52, label: "The great moth traded gold wings for teal" },
      { x: 320, y: 108, r: 40, label: "The middle lantern went dark" },
      { x: 104, y: 354, r: 34, label: "The scarlet bloom closed into a bud" },
      { x: 458, y: 302, r: 40, label: "The butterfly left its leaf" },
      { x: 248, y: 422, r: 40, label: "Stripes on the terracotta pot became spots" },
      { x: 510, y: 402, r: 46, label: "The watering can blushed from teal to rose" },
    ],
  },
  {
    name: "The Astronomer's Rooftop", left: "Last night", right: "Tonight",
    time: 110, draw: drawRooftop,
    intro: "Eight changes over the rooftops. Mind the cat — she watches you back.",
    diffs: [
      { x: 512, y: 92, r: 58, label: "The ringed planet lost its ring" },
      { x: 404, y: 88, r: 36, label: "A fifth star joined the constellation" },
      { x: 596, y: 118, r: 38, label: "The tower pennant changed from gold to teal" },
      { x: 122, y: 240, r: 48, label: "One of the chimney's smoke rings vanished" },
      { x: 322, y: 262, r: 52, label: "The telescope tube turned violet" },
      { x: 496, y: 226, r: 38, label: "The middle shirt on the line changed colour" },
      { x: 190, y: 322, r: 46, label: "The cat lost her ginger patch" },
      { x: 155, y: 426, r: 46, label: "The dormer window went dark" },
    ],
  },
  {
    name: "The Deep-Sea Reading Room", left: "Port side", right: "Starboard side",
    time: 120, draw: drawReadingRoom,
    intro: "Nine differences below the waves. The octopus librarian insists on silence.",
    diffs: [
      { x: 104, y: 118, r: 52, label: "The big fish changed from orange to violet" },
      { x: 508, y: 122, r: 56, label: "The turtle's shell spots faded away" },
      { x: 326, y: 40, r: 38, label: "The clock jumped from four to seven" },
      { x: 326, y: 196, r: 44, label: "One book spine swapped scarlet for teal" },
      { x: 262, y: 306, r: 48, label: "The teapot stopped steaming" },
      { x: 452, y: 274, r: 46, label: "The lamp shade turned mint" },
      { x: 496, y: 298, r: 44, label: "The octopus swapped her cup for a book" },
      { x: 320, y: 442, r: 44, label: "The rug's star became a ring" },
      { x: 40, y: 342, r: 40, label: "The pink bloom became a plain leaf" },
    ],
  },
  {
    name: "The Clockmaker's Workshop", left: "Before midnight", right: "After midnight",
    time: 130, draw: drawWorkshop,
    intro: "Eleven differences among the gears. Every clock here disagrees — find out why.",
    diffs: [
      { x: 316, y: 150, r: 38, label: "The smallest wall gear is missing" },
      { x: 416, y: 104, r: 44, label: "The owl fell asleep" },
      { x: 504, y: 116, r: 52, label: "The grandfather clock's hands flipped" },
      { x: 504, y: 312, r: 44, label: "The pendulum bob became a rose heart" },
      { x: 292, y: 222, r: 42, label: "The middle wall clock lost its corners" },
      { x: 230, y: 310, r: 42, label: "The middle hanging key turned verdigris" },
      { x: 145, y: 326, r: 56, label: "The blueprint gained a star sketch" },
      { x: 262, y: 308, r: 42, label: "The hourglass sand ran through" },
      { x: 362, y: 300, r: 42, label: "One candle was snuffed out" },
      { x: 412, y: 322, r: 42, label: "The jar of screws turned silver" },
      { x: 598, y: 228, r: 40, label: "The shelf bell turned silver" },
    ],
  },
  {
    name: "The Alpine Night Train", left: "The 11:58 to Mothwick", right: "The 12:58 to Mothwick",
    time: 140, draw: drawNightTrain,
    intro: "Eleven differences on the last train home. The aurora is showing off tonight.",
    diffs: [
      { x: 300, y: 92, r: 52, rx: 305, ry: 58, label: "The aurora shifted from green-gold to violet-rose" },
      { x: 566, y: 76, r: 42, label: "The moon slimmed to a crescent" },
      { x: 88, y: 208, r: 40, label: "The owl left the station sign" },
      { x: 574, y: 282, r: 42, label: "The great pine lost its star" },
      { x: 215, y: 360, r: 40, label: "A bobble hat became a flat cap" },
      { x: 202, y: 396, r: 42, label: "A wreath appeared on the first carriage" },
      { x: 444, y: 364, r: 40, label: "The last curtain was drawn half-shut" },
      { x: 592, y: 378, r: 44, label: "The headlamp went out" },
      { x: 606, y: 312, r: 44, label: "The signal turned from green to red" },
      { x: 66, y: 380, r: 48, label: "The snowman's scarf changed colour" },
      { x: 176, y: 467, r: 42, label: "The platform suitcase turned plum" },
    ],
  },
];
