"use strict";
/* Moth & Moonlight — game logic.
   Two canvases render the same scene (variant 0 / 1). Found differences get
   a gold ring on BOTH panels; the counter, field notes, score, streak,
   timer, hints, twin loupe and blink-compare all hang off one state object. */

const $ = (id) => document.getElementById(id);
const canvasL = $("canvas-left"), canvasR = $("canvas-right");
const ctxL = canvasL.getContext("2d"), ctxR = canvasR.getContext("2d");
const shellL = $("shell-left"), shellR = $("shell-right");
const loupeL = $("loupe-left"), loupeR = $("loupe-right");
const loupeCtxL = loupeL.querySelector("canvas").getContext("2d");
const loupeCtxR = loupeR.querySelector("canvas").getContext("2d");

const TOTAL_DIFFS = SCENES.reduce((n, s) => n + s.diffs.length, 0);

const state = {
  mode: "title",            // title | playing | sceneDone | gameOver | won
  scene: 0,
  found: new Set(),
  score: 0,
  streak: 0,
  bestStreak: 0,
  hints: 3,
  timeLeft: 0,
  timeTotal: 0,
  wrong: 0,
  hintsUsed: 0,
  scenesCleared: 0,
  sound: true,
  loupe: true,
  blink: false,
  cross: { x: 320, y: 240, panel: 0, visible: false },
  marks: [],                // fading wrong-click X marks {x,y,panel,until}
  rings: [],                // expanding celebration rings {x,y,start}
  hintPulse: null,          // {x,y,until}
  lastTick: 0,
  startedAt: 0,
};

/* ---------------- sound (WebAudio, all synthesized) ---------------- */
let audioCtx = null;
function beep(freq, dur, type, gain, when) {
  if (!state.sound) return;
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === "suspended") audioCtx.resume();
    const t0 = audioCtx.currentTime + (when || 0);
    const osc = audioCtx.createOscillator(), g = audioCtx.createGain();
    osc.type = type || "sine"; osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(gain || .12, t0);
    g.gain.exponentialRampToValueAtTime(.0001, t0 + dur);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(t0); osc.stop(t0 + dur + .02);
  } catch (e) { /* audio is decoration; never break the game */ }
}
const sfx = {
  found(streak) { const base = 523 * Math.pow(1.122, Math.min(streak, 8)); beep(base, .22, "sine", .14); beep(base * 1.5, .3, "sine", .1, .07); },
  wrong() { beep(150, .22, "sawtooth", .07); beep(112, .26, "sawtooth", .06, .05); },
  hint() { beep(880, .18, "triangle", .1); beep(1174, .24, "triangle", .09, .09); },
  clear() { [523, 659, 784, 1046].forEach((f, i) => beep(f, .34, "triangle", .12, i * .11)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => beep(f, .36, "sine", .11, i * .14)); },
  tick() { beep(1046, .06, "square", .035); },
};

/* ---------------- HUD ---------------- */
function fmtTime(s) {
  s = Math.max(0, Math.ceil(s));
  return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}
function setMessage(text, kind) {
  const m = $("message");
  m.textContent = text;
  m.className = kind || "";
}
function refreshHud() {
  const scene = SCENES[state.scene];
  const remaining = scene.diffs.length - state.found.size;
  $("hud-scene").textContent = (state.scene + 1) + " · " + scene.name;
  $("name-left").textContent = scene.left;
  $("name-right").textContent = scene.right;
  $("hud-remaining").textContent = remaining;
  $("hud-total").textContent = scene.diffs.length;
  $("divider-found").textContent = state.found.size;
  $("progress-fill").style.width = (state.found.size / scene.diffs.length * 100) + "%";
  $("hud-time").textContent = fmtTime(state.timeLeft);
  $("hud-time").className = state.mode === "playing" && state.timeLeft <= 15 ? "warn" : "";
  $("time-fill").style.width = (state.timeTotal ? Math.max(0, state.timeLeft / state.timeTotal * 100) : 100) + "%";
  $("hud-score").textContent = state.score.toLocaleString("en-US");
  const mult = 1 + Math.min(state.streak, 5) * .2;
  $("hud-streak").textContent = state.streak >= 2
    ? "streak " + state.streak + " · ×" + mult.toFixed(1) + " points"
    : "streak ×1";
  $("hud-hints").textContent = state.hints > 0 ? "● ".repeat(state.hints).trim() : "— none —";
  $("btn-hint").disabled = state.mode !== "playing" || state.hints <= 0;
  const pips = $("scene-pips");
  pips.innerHTML = "";
  SCENES.forEach((s, i) => {
    const d = document.createElement("div");
    d.className = "pip" + (i < state.scenesCleared ? " done" : i === state.scene ? " now" : "");
    d.title = s.name;
    pips.appendChild(d);
  });
}
function refreshNotes() {
  const list = $("found-list");
  list.innerHTML = "";
  const scene = SCENES[state.scene];
  if (state.found.size === 0) {
    const li = document.createElement("li");
    li.className = "empty-note";
    li.textContent = "Nothing circled yet — the moths are keeping secrets.";
    list.appendChild(li);
    return;
  }
  [...state.found].sort((a, b) => a - b).forEach((i) => {
    const li = document.createElement("li");
    li.textContent = scene.diffs[i].label;
    list.appendChild(li);
  });
}

/* ---------------- overlay screens ---------------- */
function showOverlay(kicker, title, text, extraHtml, primaryLabel, onPrimary, secondaryLabel, onSecondary) {
  $("overlay-kicker").textContent = kicker;
  $("overlay-title").textContent = title;
  $("overlay-text").textContent = text;
  $("overlay-extra").innerHTML = extraHtml || "";
  const p = $("overlay-primary"), s = $("overlay-secondary");
  p.textContent = primaryLabel;
  p.onclick = () => { hideOverlay(); onPrimary && onPrimary(); };
  if (secondaryLabel) {
    s.textContent = secondaryLabel;
    s.classList.remove("hidden");
    s.onclick = () => { hideOverlay(); onSecondary && onSecondary(); };
  } else s.classList.add("hidden");
  $("overlay").classList.remove("hidden");
  p.focus();
}
function hideOverlay() { $("overlay").classList.add("hidden"); }

function titleScreen() {
  state.mode = "title";
  showOverlay(
    "Welcome, night gardener",
    "Two pictures. One is lying.",
    "Five twin scenes hide " + TOTAL_DIFFS + " differences. Click either picture where the twins disagree — " +
    "found differences are circled in gold on both. Wrong clicks cost 5 seconds and break your streak. " +
    "Hover for the twin loupe, hold Space to blink-compare, and spend hints wisely (−150).",
    "<div class='stars'>✦ ✦ ✦</div><p>Conservatory · Rooftop · Reading Room · Workshop · Night Train</p>",
    "Begin the hunt",
    () => startGame()
  );
  refreshHud();
}
function howScreen() {
  const wasPlaying = state.mode === "playing";
  if (wasPlaying) state.mode = "paused";
  showOverlay(
    "How to play",
    "Spot what changed",
    "Each scene shows an original (left) and its twin (right) with a handful of quiet changes. " +
    "Click a change on either panel. The big counter tells you how many still hide. " +
    "Clear a scene before its clock runs out to earn a time bonus and up to three stars; " +
    "clear all five to win. Keyboard: arrows move the crosshair, Enter marks, H spends a hint, " +
    "hold Space to blink-compare, L toggles the loupe, M mutes.",
    "",
    wasPlaying ? "Back to the hunt" : "Begin the hunt",
    () => { if (wasPlaying) { state.mode = "playing"; refreshHud(); } else startGame(); }
  );
}

/* ---------------- game flow ---------------- */
function startGame() {
  state.score = 0; state.streak = 0; state.bestStreak = 0;
  state.wrong = 0; state.hintsUsed = 0; state.scenesCleared = 0;
  state.startedAt = performance.now();
  startScene(0);
}
function startScene(i) {
  state.scene = i;
  state.found = new Set();
  state.hints = 3;
  state.streak = 0;
  state.marks = []; state.rings = []; state.hintPulse = null;
  state.timeTotal = SCENES[i].time;
  state.timeLeft = SCENES[i].time;
  state.mode = "playing";
  setMessage(SCENES[i].intro);
  refreshHud(); refreshNotes();
}
function sceneCleared() {
  state.mode = "sceneDone";
  state.scenesCleared = state.scene + 1;
  const timeBonus = Math.round(state.timeLeft) * 10;
  const noHintBonus = state.hints === 3 ? 250 : 0;
  state.score += timeBonus + noHintBonus;
  const frac = state.timeLeft / state.timeTotal;
  const stars = frac > .45 ? 3 : frac > .2 ? 2 : 1;
  sfx.clear();
  refreshHud();
  const last = state.scene === SCENES.length - 1;
  const rows =
    "<table>" +
    "<tr><td>Time bonus</td><td>+" + timeBonus + "</td></tr>" +
    (noHintBonus ? "<tr><td>No hints used</td><td>+" + noHintBonus + "</td></tr>" : "") +
    "<tr><td>Total score</td><td>" + state.score.toLocaleString("en-US") + "</td></tr></table>";
  if (last) {
    state.mode = "won";
    const mins = Math.round((performance.now() - state.startedAt) / 1000);
    showOverlay(
      "All five twins unmasked",
      "The moths applaud you. 🏆",
      "Every one of the " + TOTAL_DIFFS + " differences found. Best streak " + state.bestStreak +
      ", " + state.wrong + " wrong clicks, " + state.hintsUsed + " hints spent, " +
      Math.floor(mins / 60) + "m " + (mins % 60) + "s on the clock.",
      "<div class='stars'>" + "★".repeat(stars) + "☆".repeat(3 - stars) + "</div>" + rows,
      "Play again",
      () => startGame()
    );
  } else {
    showOverlay(
      "Scene " + (state.scene + 1) + " cleared",
      SCENES[state.scene].name + " — solved!",
      "Next: " + SCENES[state.scene + 1].name + ". " + SCENES[state.scene + 1].intro,
      "<div class='stars'>" + "★".repeat(stars) + "☆".repeat(3 - stars) + "</div>" + rows,
      "Next scene →",
      () => startScene(state.scene + 1),
      "Replay this scene",
      () => startScene(state.scene)
    );
  }
}
function timeOut() {
  state.mode = "gameOver";
  sfx.lose();
  const remaining = SCENES[state.scene].diffs.length - state.found.size;
  showOverlay(
    "The clock ran out",
    "The twins keep " + remaining + " secret" + (remaining === 1 ? "" : "s") + "…",
    "You circled " + state.found.size + " of " + SCENES[state.scene].diffs.length +
    " in " + SCENES[state.scene].name + ". The hint button and blink-compare are your friends — try again.",
    "<table><tr><td>Score so far</td><td>" + state.score.toLocaleString("en-US") + "</td></tr></table>",
    "Retry this scene",
    () => startScene(state.scene),
    "Restart whole game",
    () => startGame()
  );
  refreshHud();
}

/* ---------------- marking differences ---------------- */
function markAt(x, y, panel) {
  if (state.mode !== "playing") return;
  const scene = SCENES[state.scene];
  /* normalised elliptical distance: a diff may declare rx/ry (the aurora
     spans the whole sky, so its click area does too) */
  const ndist = (d) => Math.hypot((x - d.x) / (d.rx || d.r), (y - d.y) / (d.ry || d.r));
  let hit = -1, best = Infinity;
  scene.diffs.forEach((d, i) => {
    if (state.found.has(i)) return;
    const dist = ndist(d);
    if (dist <= 1 && dist < best) { best = dist; hit = i; }
  });
  if (hit >= 0) {
    state.found.add(hit);
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    const mult = 1 + Math.min(state.streak - 1, 5) * .2;
    const pts = Math.round(100 * mult);
    state.score += pts;
    state.rings.push({ x: scene.diffs[hit].x, y: scene.diffs[hit].y, start: performance.now() });
    sfx.found(state.streak);
    const remaining = scene.diffs.length - state.found.size;
    setMessage("◎ " + scene.diffs[hit].label + "  (+" + pts + ")" +
      (remaining ? " — " + remaining + " still hiding." : ""), "good");
    refreshHud(); refreshNotes();
    if (remaining === 0) setTimeout(sceneCleared, 650);
  } else {
    /* clicking an already-found difference is a gentle no-op, not a penalty */
    const already = scene.diffs.some((d, i) => state.found.has(i) &&
      Math.hypot((x - d.x) / (d.rx || d.r), (y - d.y) / (d.ry || d.r)) <= 1);
    if (already) { setMessage("Already circled — that one is in your field notes."); return; }
    state.wrong += 1;
    state.streak = 0;
    state.timeLeft = Math.max(0, state.timeLeft - 5);
    state.marks.push({ x, y, panel, until: performance.now() + 900 });
    const shell = panel === 0 ? shellL : shellR;
    shell.classList.remove("shake"); void shell.offsetWidth; shell.classList.add("shake");
    sfx.wrong();
    setMessage("✕ Nothing changed there — 5 seconds gone, streak broken.", "bad");
    refreshHud();
    if (state.timeLeft <= 0) timeOut();
  }
}
function useHint() {
  if (state.mode !== "playing" || state.hints <= 0) return;
  const scene = SCENES[state.scene];
  const left = scene.diffs.map((d, i) => i).filter((i) => !state.found.has(i));
  if (!left.length) return;
  const pick = scene.diffs[left[Math.floor(Math.random() * left.length)]];
  state.hints -= 1;
  state.hintsUsed += 1;
  state.score = Math.max(0, state.score - 150);
  state.hintPulse = { x: pick.x, y: pick.y, until: performance.now() + 2600 };
  sfx.hint();
  setMessage("💡 A moth circles somewhere on both pictures… (−150)", "");
  refreshHud();
}

/* ---------------- rendering ---------------- */
function drawPanel(ctx, variant, t, now) {
  const scene = SCENES[state.scene];
  ctx.clearRect(0, 0, W, H);
  scene.draw(ctx, variant, t);
  /* found rings on both panels */
  for (const i of state.found) {
    const d = scene.diffs[i];
    ctx.save();
    ctx.strokeStyle = "#f2c14e"; ctx.lineWidth = 4;
    ctx.shadowColor = "rgba(242,193,78,.9)"; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(d.x, d.y, Math.max(24, d.r * .78), 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "rgba(255,246,216,.95)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(d.x, d.y, Math.max(24, d.r * .78) + 5, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    circ(ctx, d.x + Math.max(24, d.r * .78) * .72, d.y - Math.max(24, d.r * .78) * .72, 11, "#8be26e");
    ctx.strokeStyle = "#17351a"; ctx.lineWidth = 2.6; ctx.lineCap = "round";
    const bx = d.x + Math.max(24, d.r * .78) * .72, by = d.y - Math.max(24, d.r * .78) * .72;
    ctx.beginPath(); ctx.moveTo(bx - 5, by); ctx.lineTo(bx - 1.5, by + 4); ctx.lineTo(bx + 5.5, by - 4.5); ctx.stroke();
  }
  /* expanding celebration rings */
  state.rings = state.rings.filter((r) => now - r.start < 700);
  for (const r of state.rings) {
    const p = (now - r.start) / 700;
    ctx.save();
    ctx.globalAlpha = 1 - p;
    ctx.strokeStyle = "#ffe29a"; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.arc(r.x, r.y, 18 + p * 52, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  /* hint pulse */
  if (state.hintPulse && now < state.hintPulse.until) {
    const p = 1 - (state.hintPulse.until - now) / 2600;
    const rad = 30 + Math.sin(p * Math.PI * 6) * 12;
    ctx.save();
    ctx.strokeStyle = "#57d9c5"; ctx.lineWidth = 3.6; ctx.setLineDash([9, 7]);
    ctx.shadowColor = "rgba(87,217,197,.9)"; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(state.hintPulse.x, state.hintPulse.y, rad, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  } else state.hintPulse = null;
  /* wrong-click X marks (only on the panel clicked) */
  state.marks = state.marks.filter((m) => now < m.until);
  for (const m of state.marks) {
    if (m.panel !== variant) continue;
    ctx.save();
    ctx.globalAlpha = Math.min(1, (m.until - now) / 450);
    ctx.strokeStyle = "#ff5252"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.shadowColor = "rgba(255,82,82,.8)"; ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(m.x - 13, m.y - 13); ctx.lineTo(m.x + 13, m.y + 13);
    ctx.moveTo(m.x + 13, m.y - 13); ctx.lineTo(m.x - 13, m.y + 13);
    ctx.stroke();
    ctx.restore();
  }
  /* keyboard crosshair */
  if (state.cross.visible && state.cross.panel === variant && state.mode === "playing") {
    const { x, y } = state.cross;
    ctx.save();
    ctx.strokeStyle = "#57d9c5"; ctx.lineWidth = 2.6;
    ctx.shadowColor = "rgba(87,217,197,.9)"; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(x, y, 19, 0, Math.PI * 2); ctx.stroke();
    line(ctx, x - 27, y, x - 9, y, "#57d9c5", 2.6);
    line(ctx, x + 9, y, x + 27, y, "#57d9c5", 2.6);
    line(ctx, x, y - 27, x, y - 9, "#57d9c5", 2.6);
    line(ctx, x, y + 9, x, y + 27, "#57d9c5", 2.6);
    ctx.restore();
  }
  /* blink-compare: while held, the right panel flickers to the original */
  if (state.blink && variant === 1 && Math.floor(now / 260) % 2 === 0) {
    ctx.save();
    ctx.globalAlpha = .92;
    scene.draw(ctx, 0, t);
    ctx.restore();
    rr(ctx, W / 2 - 92, 14, 184, 30, 15); ctx.fillStyle = "rgba(20,16,33,.82)"; ctx.fill();
    ctx.fillStyle = "#ffe29a"; ctx.font = "bold 15px system-ui"; ctx.textAlign = "center";
    ctx.fillText("👁 blink-compare", W / 2, 35); ctx.textAlign = "left";
  }
}
function frame(now) {
  const t = now / 1000;
  if (state.mode === "playing") {
    const dt = Math.min(.1, (now - state.lastTick) / 1000 || 0);
    const before = Math.ceil(state.timeLeft);
    state.timeLeft -= dt;
    if (state.timeLeft <= 10.5 && Math.ceil(state.timeLeft) !== before && state.timeLeft > 0) sfx.tick();
    if (state.timeLeft <= 0) { state.timeLeft = 0; refreshHud(); timeOut(); }
    else refreshHud();
  }
  state.lastTick = now;
  drawPanel(ctxL, 0, t, now);
  drawPanel(ctxR, 1, t, now);
  requestAnimationFrame(frame);
}

/* ---------------- input ---------------- */
function canvasPos(evt, canvas) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (evt.clientX - rect.left) / rect.width * W,
    y: (evt.clientY - rect.top) / rect.height * H,
    rect,
  };
}
function bindPanel(canvas, shell, loupe, loupeCtx, panel) {
  canvas.addEventListener("click", (evt) => {
    const p = canvasPos(evt, canvas);
    markAt(p.x, p.y, panel);
  });
  canvas.addEventListener("mousemove", (evt) => {
    if (!state.loupe || state.mode !== "playing") { loupeL.classList.remove("on"); loupeR.classList.remove("on"); return; }
    const p = canvasPos(evt, canvas);
    /* twin loupe: same spot magnified on BOTH panels at once */
    [[shellL, loupeL, loupeCtxL, canvasL], [shellR, loupeR, loupeCtxR, canvasR]].forEach(([sh, lp, lctx, src]) => {
      const rect = src.getBoundingClientRect();
      const shellRect = sh.getBoundingClientRect();
      const cx = rect.left - shellRect.left + p.x / W * rect.width;
      const cy = rect.top - shellRect.top + p.y / H * rect.height;
      lp.style.left = (cx - 75) + "px";
      lp.style.top = (cy - 75) + "px";
      lp.classList.add("on");
      lctx.clearRect(0, 0, 150, 150);
      lctx.imageSmoothingEnabled = true;
      const zoom = 2.1, sw = 150 / zoom;
      lctx.drawImage(src, p.x - sw / 2, p.y - sw / 2, sw, sw * H / W * (W / H), 0, 0, 150, 150);
      lctx.strokeStyle = "rgba(242,193,78,.85)"; lctx.lineWidth = 1.6;
      lctx.beginPath(); lctx.moveTo(75, 58); lctx.lineTo(75, 92); lctx.moveTo(58, 75); lctx.lineTo(92, 75); lctx.stroke();
    });
  });
  canvas.addEventListener("mouseleave", () => { loupeL.classList.remove("on"); loupeR.classList.remove("on"); });
  canvas.addEventListener("focus", () => { state.cross.panel = panel; state.cross.visible = true; });
  canvas.addEventListener("blur", () => { state.cross.visible = false; });
}
bindPanel(canvasL, shellL, loupeL, loupeCtxL, 0);
bindPanel(canvasR, shellR, loupeR, loupeCtxR, 1);

$("btn-hint").addEventListener("click", useHint);
$("btn-how").addEventListener("click", howScreen);
$("btn-restart").addEventListener("click", () => { hideOverlay(); startGame(); });
$("btn-sound").addEventListener("click", () => {
  state.sound = !state.sound;
  $("btn-sound").textContent = "Sound: " + (state.sound ? "on" : "off");
  $("btn-sound").setAttribute("aria-pressed", String(state.sound));
});
$("btn-loupe").addEventListener("click", () => {
  state.loupe = !state.loupe;
  $("btn-loupe").classList.toggle("toggle-on", state.loupe);
  $("btn-loupe").setAttribute("aria-pressed", String(state.loupe));
  if (!state.loupe) { loupeL.classList.remove("on"); loupeR.classList.remove("on"); }
});
const blinkBtn = $("btn-blink");
blinkBtn.addEventListener("pointerdown", () => { state.blink = true; });
["pointerup", "pointerleave", "pointercancel"].forEach((ev) =>
  blinkBtn.addEventListener(ev, () => { state.blink = false; }));

document.addEventListener("keydown", (evt) => {
  const k = evt.key.toLowerCase();
  if (k === " " || evt.code === "Space") {
    if (state.mode === "playing") { state.blink = true; evt.preventDefault(); }
    return;
  }
  if (state.mode !== "playing") return;
  const step = evt.shiftKey ? 26 : 11;
  if (evt.key.startsWith("Arrow")) {
    state.cross.visible = true;
    if (evt.key === "ArrowLeft") state.cross.x = Math.max(8, state.cross.x - step);
    if (evt.key === "ArrowRight") state.cross.x = Math.min(W - 8, state.cross.x + step);
    if (evt.key === "ArrowUp") state.cross.y = Math.max(8, state.cross.y - step);
    if (evt.key === "ArrowDown") state.cross.y = Math.min(H - 8, state.cross.y + step);
    evt.preventDefault();
  } else if (evt.key === "Enter") {
    markAt(state.cross.x, state.cross.y, state.cross.panel);
  } else if (k === "h") useHint();
  else if (k === "l") $("btn-loupe").click();
  else if (k === "m") $("btn-sound").click();
  else if (k === "tab") state.cross.panel = state.cross.panel === 0 ? 1 : 0;
});
document.addEventListener("keyup", (evt) => {
  if (evt.code === "Space") state.blink = false;
});

/* ---------------- screenshot / demo hooks ----------------
   ?shot=N starts scene N mid-hunt with a few differences already circled,
   so screenshots show real gameplay: twin panels, gold rings, several
   differences still hiding, and the remaining counter. ?demo=1 does the
   same for scene 1 without the title overlay. Normal play ignores both. */
function applyShotHook() {
  const params = new URLSearchParams(location.search);
  const shot = params.get("shot");
  if (shot === null && !params.has("demo")) return false;
  const idx = Math.min(SCENES.length - 1, Math.max(0, parseInt(shot || "1", 10) - 1 || 0));
  state.score = 1250 + idx * 900;
  state.scenesCleared = idx;
  startScene(idx);
  const preFound = [0, 2, 4].filter((i) => i < SCENES[idx].diffs.length);
  preFound.forEach((i) => state.found.add(i));
  state.streak = preFound.length;
  state.timeLeft = Math.round(SCENES[idx].time * .62);
  setMessage("◎ " + SCENES[idx].diffs[preFound[preFound.length - 1]].label +
    " — " + (SCENES[idx].diffs.length - state.found.size) + " still hiding.", "good");
  refreshHud(); refreshNotes();
  return true;
}

/* ---------------- boot ---------------- */
refreshHud(); refreshNotes();
if (!applyShotHook()) titleScreen();
requestAnimationFrame(frame);
