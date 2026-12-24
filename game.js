"use strict";
const canvas = document.querySelector("canvas"),
  nameBox = document.querySelector("input"),
  ctx = canvas.getContext("2d", { alpha: false });
const cyan = "#57ffdf",
  red = "#ff4a59",
  gold = "#ffc254",
  snow = "#f3f5ee",
  dim = "#98aabe",
  navy = "#080e1e";
const stage = ["FLICK", "TRACK", "CLUTCH"],
  hints = [
    "Click the cyan targets",
    "Hold and follow the ring",
    "Hit cyan. Avoid red.",
  ];
const ghostArt = new Image();
ghostArt.src = "assets/ghost.svg";
const params = new URLSearchParams(location.search),
  audience = params.has("audience");
let c = ctx,
  now = 0,
  state = "menu",
  before = "menu",
  since = 0,
  t = 0,
  ptr = { x: 720, y: 405, down: false },
  buttons = [],
  run,
  ghost,
  pausedAt,
  win = false,
  focusTime = 0,
  showGhost = true,
  beat = 0,
  stageCue = -4,
  arena,
  sky,
  saveOK = true;
const handoffMs = 12000;
const bot = training(),
  key = "clutch-arcade-v1";
function dateKey() {
  return new Date().toDateString();
}
function read() {
  try {
    const db = JSON.parse(localStorage.getItem(key));
    if (db?.date === dateKey() && Array.isArray(db.ranks)) return db;
  } catch {
    saveOK = false;
  }
  return { date: dateKey(), ranks: [], champ: null };
}
let table = read();
try {
  // Retire the old nickname preference on shared kiosks.
  localStorage.removeItem(key + "name");
  muted = localStorage.getItem(key + "mute") === "1";
} catch {}
function store(key, v) {
  try {
    localStorage.setItem(key, v);
  } catch {
    saveOK = false;
  }
}
function refresh() {
  if (saveOK || table.date !== dateKey()) table = read();
}
function resize() {
  const scale = clamp((canvas.clientWidth * devicePixelRatio) / W, 1, 2);
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
}
window.onresize = resize;
resize();
const fmt = (n) => Math.round(n).toLocaleString("en-US");
function txt(
  s,
  x,
  y,
  size = 20,
  color = snow,
  font = "Bar",
  align = "left",
  spacing = 0,
  max = 1430,
) {
  c.fillStyle = color;
  c.font =
    (font === "mono" ? "bold " : "") +
    size +
    "px " +
    (font === "mono" ? "Menlo,monospace" : font + ",sans-serif");
  c.letterSpacing = spacing + "px";
  c.textAlign = align;
  c.textBaseline = "middle";
  c.fillText(s, x, y, max);
  c.letterSpacing = "0px";
}
const label = (s, x, y, col = dim, align = "left", size = 14) =>
  txt(s, x, y, size, col, "mono", align, 1.5);
const head = (s, x, y, size, col = snow, align = "left", max = 1440) =>
  txt(s, x, y, size, col, "Head", align, 0, max);
function box(x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}
function line(x, y, u, v, color, width = 1) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function poly(pts, fill, stroke, width = 1) {
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.stroke();
  }
}
function arc(x, y, r, color, width = 0, a = 0, b = Math.PI * 2) {
  c.beginPath();
  c.arc(x, y, r, a, b);
  if (width) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  } else {
    c.fillStyle = color;
    c.fill();
  }
}
function grad(x, y, u, v, colors) {
  let g = c.createLinearGradient(x, y, u, v);
  colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col));
  return g;
}
function bloom(x, y, r, color) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, color.slice(0, 7) + "00");
  box(x - r, y - r, r * 2, r * 2, g);
}
function tag(x, y, w, h, color, stroke) {
  poly(
    [x, y, x + w, y, x + w, y + h - 13, x + w - 13, y + h, x, y + h],
    color,
    stroke,
    1.6,
  );
}
function hit(b) {
  return ptr.x >= b.x && ptr.x < b.x + b.w && ptr.y >= b.y && ptr.y < b.y + b.h;
}
function button(x, y, w, h, title, action, main = false) {
  let b = { x, y, w, h, action, title };
  buttons.push(b);
  const hover = !audience && hit(b);
  tag(
    x,
    y,
    w,
    h,
    main ? (hover ? "#dffff3" : cyan) : hover ? "#263f50" : "#0e182bee",
    main ? null : hover ? cyan : "#35495e",
  );
  if (main) {
    head(title, x + 30, y + h * 0.47, h * 0.45, navy);
    for (let i = 0; i < 2; i++) {
      const a = x + w - 57 + i * 13;
      poly(
        [
          a,
          y + h * 0.35,
          a + 8,
          y + h * 0.35,
          a + 18,
          y + h * 0.5,
          a + 8,
          y + h * 0.65,
          a,
          y + h * 0.65,
          a + 10,
          y + h * 0.5,
        ],
        navy,
      );
    }
  } else label(title, x + w / 2, y + h / 2, hover ? cyan : snow, "center", 15);
}
function cached(fn) {
  const page = document.createElement("canvas");
  page.width = W;
  page.height = H;
  c = page.getContext("2d");
  fn();
  c = ctx;
  return page;
}
function scenery() {
  const rand = rng(560);
  box(
    0,
    0,
    W,
    H,
    grad(0, 0, 0, 670, ["#070e21", "#172344", "#683455", "#161128"]),
  );
  bloom(1047, 377, 582, "#ff5144a6");
  for (let i = 0; i < 390; i++)
    arc(rand() * W, rand() * 500, rand() * 1.15, "#fff8d469");
  c.save();
  arc(1055, 345, 282, "#ff523e");
  c.clip();
  box(
    758,
    60,
    600,
    590,
    grad(0, 60, 0, 565, ["#ffbc65", "#ff6145", "#ef204a"]),
  );
  for (let i = 0; i < 42; i++)
    box(757, 214 + i * 10, 600, 1 + i * 0.15, "#42143970");
  c.restore();
  for (let i = 0; i < 36; i++) {
    let x = rand() * W,
      y = 80 + rand() * 400;
    poly([x - 80, y + 25, x + rand() * 260, y, x, y + 20], "#ffb88727");
  }
  for (let j = 0; j < 3; j++) {
    for (let x = 0; x < W;) {
      let w = 23 + rand() * 70,
        y = 260 + j * 64 + rand() * 185;
      if (x > 1240 || x < 760) y -= rand() * 142;
      const col = ["#542b4a", "#282441", "#0f162d"][j];
      box(x, y, w, 700, col);
      box(x + 5, y - 14, w * 0.37, 30, col);
      if (rand() < 0.55) {
        box(x + 7, y - 55, 2, 54, col);
        box(x + 6, y - 55, 4, 4, red);
      }
      for (let z = y + 12; z < 650; z += 9)
        if (rand() < 0.65)
          box(
            x + 3,
            z,
            w * rand(),
            2,
            rand() > 0.5 ? "#fa79564d" : "#5fa5c752",
          );
      x += w + rand() * 8;
    }
  }
  for (let i = 0; i < 27; i++) {
    let x = rand() * 1500,
      y = rand() * 640;
    line(
      x,
      y,
      x + rand() * 280,
      y - 28,
      i % 2 ? "#ff714689" : "#ffccb74d",
      rand() * 2,
    );
  }
  box(
    0,
    0,
    930,
    H,
    grad(0, 0, 930, 0, ["#070e1e", "#081022f8", "#091022db", "#09112500"]),
  );
  box(0, 0, W, 145, grad(0, 0, 0, 145, ["#050b1ceb", "#070c1a00"]));
  c.drawImage(ghostArt, 661, 30, 797, 733);
  box(
    0,
    460,
    W,
    273,
    grad(0, 460, 0, 705, ["#070d1c00", "#090e1e59", "#090d1d"]),
  );
  for (let i = 0; i < 60000; i++) {
    let x = rand() * W,
      y = rand() * 650;
    box(x, y, 1, 1, rand() < 0.5 ? "#ffffff0a" : "#00000015");
  }
}
function floor() {
  box(0, 0, W, H, "#080f21");
  bloom(720, 410, 725, "#183d59ae");
  for (let x = 20; x < W; x += 50) line(x, 0, x, H, "#75cde810");
  for (let y = 5; y < H; y += 50) line(0, y, W, y, "#75cde810");
  for (let x = 20; x < W; x += 100)
    for (let y = 5; y < H; y += 100) {
      box(x - 2, y, 5, 1, "#7ac6df45");
      box(x, y - 2, 1, 5, "#7ac6df45");
    }

  const rand = rng(99);
  for (let j = 0; j < 2; j++) {
    for (let x = 0; x < W;) {
      let w = 18 + rand() * 57,
        y = 566 + j * 53 + rand() * 87 - 100 * (Math.abs(720 - x) / 720) ** 3;
      box(x, y, w, 700 - y, j ? "#091325ac" : "#12253c8a");
      box(x + 4, y - 16, w * 0.58, 16, "#0c1a308a");
      box(x + 7, y - 32, 2, 29, "#172d44");
      for (let b = y + 8; b < 681; b += 12)
        if (rand() < 0.63) box(x + 4, b, rand() * w * 0.8, 2, "#387b9044");
      x += w + 4;
    }
  }
  box(0, 606, W, 92, grad(0, 606, 0, 698, ["#0b263c00", "#0a1529"]));
  for (let i = 0; i < 32; i++)
    line(720 + (i - 16) * 20, 612, 720 + (i - 16) * 120, 696, "#36779535");
  for (let i = 1; i < 7; i++)
    line(0, 612 + i * i * 2.23, W, 612 + i * i * 2.23, "#3887992f");
  for (let r = 130; r <= 535; r += 100) arc(720, 405, r, "#56b3dc13", 1.4);
  for (let i of [0, 1]) {
    c.save();
    if (i) {
      c.translate(W, H);
      c.rotate(Math.PI);
    }
    line(36, 189, 36, 134, "#44607a", 3);
    line(36, 134, 93, 134, "#44607a", 3);
    for (let a = 0; a < 11; a++)
      line(31, 300 + a * 21, 41, 300 + a * 21, "#39546a", 2);
    c.restore();
  }
}
function logo() {
  for (let i = 0; i < 3; i++) {
    const x = 66 + i * 14;
    poly([x, 60, x + 17, 29, x + 28, 29, x + 11, 60], cyan);
  }
  head("CLUTCH", 131, 43, 35);
  label("ARCADE", 244, 46, "#8795aa", "left", 14);
}
function topBar() {
  logo();
  button(802, 24, 199, 46, "LEADERBOARD", () => go("ranks"));
  button(1015, 24, 170, 46, "SPECTATOR", watch);
  button(1199, 24, 175, 46, muted ? "SOUND  OFF" : "SOUND  ON", toggle);
  line(65, 89, 1375, 89, "#afc5db35");
}
function cross(x, y, r, col) {
  arc(x, y, r * 0.66, col, 2.5);
  for (let i = 0; i < 4; i++) {
    const a = Math.cos((i * Math.PI) / 2),
      b = Math.sin((i * Math.PI) / 2);
    line(x + r * a * 0.43, y + r * b * 0.43, x + r * a, y + r * b, col, 2.5);
  }
  arc(x, y, r * 0.11, col);
}
function badges() {
  box(0, 643, W, 167, "#090f1f");
  line(66, 643, 1374, 643, "#425063");
  for (let i = 0; i < 3; i++) {
    const x = 72 + i * 445,
      y = 722;
    if (i) line(x - 25, 682, x - 25, 764, "#29384f");
    const col = i === 2 ? red : cyan;
    if (i === 0) cross(x + 36, y, 31, col);
    if (i === 1) {
      arc(x + 39, y, 22, col, 3);
      arc(x + 39, y, 10, col);
      for (let j = -1; j <= 1; j++)
        line(
          x - 4 + 10 * Math.abs(j),
          y + j * 12,
          x + 26 - Math.abs(j) * 6,
          y + j * 12,
          col,
          3,
        );
    }
    if (i === 2) {
      poly([x + 34, y - 29, x + 63, y, x + 34, y + 29, x + 5, y], null, red, 3);
      xmark(x + 34, y, 9, red, 4);
    }
    label("0" + (i + 1), x + 93, y - 17, col);
    head(stage[i], x + 133, y - 19, 34);
    txt(hints[i], x + 92, y + 22, 20, "#a7bbcd");
  }
}
function lobby() {
  c.drawImage(sky, 0, 0);
  for (let i = 0; i < 47; i++) {
    let x = 594 + ((i * 113 + now * 0.049) % 850),
      y = 622 - ((i * 61 + now * 0.026) % 540);
    line(x, y, x + 3 + (i % 8), y - (i % 5), "#ffba75a0", 1 + (i % 3));
  }
  topBar();
  box(77, 155, 51, 3, cyan);
  label("45 SECONDS   /   3 STAGES", 147, 157, cyan, "left", 16);
  c.save();
  c.translate(53, 295);
  c.transform(1.16, 0, -0.045, 1, 0, 0);
  head("CLUTCH", -4, 8, 219, "#254760");
  head("CLUTCH", 0, 0, 219);
  c.save();
  c.beginPath();
  c.rect(-20, 57, 770, 40);
  c.clip();
  head("CLUTCH", -2, 0, 219, cyan);
  c.restore();
  c.restore();
  head("BEAT THE GHOST.", 76, 420, 51);
  head("TAKE THE CROWN.", 398, 420, 51, cyan);
  tag(
    78,
    479,
    226,
    80,
    "#0c1729e6",
    document.activeElement === nameBox ? cyan : "#3f5269",
  );
  label("PLAYER NAME", 97, 498, "#95acbf", "left", 12);
  button(323, 479, 326, 80, "PLAY NOW", start, true);
  label("ENTER  /  START", 326, 590, dim, "left", 13);
  label("M  /  SOUND", 82, 590, dim, "left", 13);
  const g = table.champ || bot;
  tag(1000, 520, 366, 89, "#080e1fee", "#937454");
  box(1000, 520, 5, 89, gold);
  label(
    table.champ ? "TODAY’S GHOST" : "TRAINING GHOST",
    1025,
    543,
    gold,
    "left",
    13,
  );
  head(g.name, 1025, 578, 35, snow, "left", 162);
  head(fmt(g.score), 1340, 578, 39, gold, "right");
  badges();
}
function xmark(x, y, r, col, d = 3) {
  line(x - r, y - r, x + r, y + r, col, d);
  line(x + r, y - r, x - r, y + r, col, d);
}
function target(p, trap, frac, lock = false, held = false) {
  const { x, y, r } = p,
    col = trap ? red : cyan;
  bloom(x, y, r * 1.72, trap ? "#ff293747" : "#0dfdd949");
  if (trap) {
    c.save();
    c.translate(x, y);
    c.rotate(Math.PI / 4);
    box(-35, -35, 70, 70, "#501832");
    c.strokeStyle = red;
    c.lineWidth = 4;
    c.strokeRect(-35, -35, 70, 70);
    box(-19, -3, 38, 6, red);
    box(-3, -19, 6, 38, red);
    c.restore();
    return;
  }
  arc(x, y, r, held ? "#39ffdc8f" : "#0c444e");
  arc(x, y, r, col, 3);
  arc(x, y, r * 0.68, "#6cfff486", 2);
  arc(x, y, r * 0.38, held ? snow : cyan);
  arc(x, y, r * 0.16, held ? cyan : "#0c3941");
  for (let j = 0; j < 4; j++) {
    let a = t * 0.002 + (j * Math.PI) / 2;
    arc(x, y, r + 8, held ? snow : col, 4, a, a + 0.53);
  }
  if (!lock) arc(x, y, r - 6, "#efffffda", 3, -1.57, 4.71 - frac * 6.28);
  else {
    head(
      held ? "LOCKED" : "HOLD",
      x,
      y + r + 27,
      24,
      held ? cyan : snow,
      "center",
    );
  }
}
function trail(r, time, col, player = false) {
  let end = sample(r.path, time);
  for (let j = 10; j >= 1; j--) {
    const p = sample(r.path, time - j * 15),
      q = sample(r.path, time - (j - 1) * 15);
    c.globalAlpha = (11 - j) * 0.055;
    line(p.x, p.y, q.x, q.y, col, (11 - j) * 0.54);
  }
  c.globalAlpha = 1;
  if (!player) {
    let { x, y } = end;
    c.save();
    c.translate(x, y);
    c.rotate(Math.PI / 4);
    c.strokeStyle = gold;
    c.lineWidth = 2;
    c.strokeRect(-10, -10, 20, 20);
    c.restore();
    arc(x, y, 3, gold);
    let e = latest(r, time);
    if (e && time - e.t < 130)
      arc(x, y, 19 + (time - e.t) * 0.1, "#ffc25485", 2);
  }
  return end;
}

function particles(e, dt) {
  const f = dt / 480,
    bad = e.type !== "hit",
    col = bad ? red : cyan;
  c.save();
  c.globalAlpha = clamp(1 - f * f);
  for (let j = 0; j < 19; j++) {
    let a = j * 2.4,
      r = (1 - (1 - f) ** 3) * (30 + (j % 7) * 10),
      x = e.x + r * Math.cos(a),
      y = e.y + r * Math.sin(a) + f * f * 30;
    line(
      x,
      y,
      x + Math.cos(a) * 10,
      y + Math.sin(a) * 10,
      j % 4 ? col : snow,
      3 - (j % 2),
    );
  }
  arc(e.x, e.y, 18 + f * 61, col, 3 * (1 - f) + 0.1);
  head(
    (bad ? (e.type === "bait" ? "BAIT  " : "MISS  ") : "+") + e.points,
    e.x,
    e.y - 38 - f * 52,
    36,
    bad ? red : snow,
    "center",
  );
  c.restore();
}
function field(time, review = false) {
  c.drawImage(arena, 0, 0);
  const w = wave(time),
    me = latest(run, time),
    them = latest(ghost, time),
    p = review ? sample(run.path, time) : ptr;
  let phase = Math.floor(time / 15000);
  if (w) {
    if (me?.id !== w.id) {
      for (let b of w.traps) target(b, true);
      target(w, false, (time - w.start) / (w.end - w.start));
    } else {
      if (me.type !== "hit") arc(w.x, w.y, w.r, "#57ffdf58", 2);
      if (me.type === "bait") {
        xmark(me.x, me.y, 23, red, 4);
      }
      if (me.type === "hit" && time - me.t < 420) {
        let f = (time - me.t) / 420;
        c.save();
        c.globalAlpha = 1 - f;
        bloom(w.x, w.y, 140, "#36ffd557");
        arc(w.x, w.y, w.r + f * 93, "#57ffdf7d", 2);
        c.restore();
      }
    }
  } else if (phase === 1) {
    const a = tracking(time),
      ok = p.down && dist(a, p) <= a.r;
    for (let j = 1; j < 21; j++) {
      const b = tracking(time + j * 31);
      arc(b.x, b.y, 2.7, "#72e9da60");
    }
    target(a, false, 0, true, ok);
    if (ok && me?.type === "lock") head("+12", a.x + 79, a.y - 40, 26, cyan);
  }
  const rival = showGhost || review ? trail(ghost, time, gold) : null;
  trail(run, time, cyan, true);
  if (me && time - me.t < 480 && me.type !== "lock") particles(me, time - me.t);
  if (phase === 2 && time > 40000 && time % 1000 < 230) {
    let f = 1 - (time % 1000) / 230;
    box(0, 0, W, 8, "rgba(255,80,75," + f + ")");
    box(0, 802, W, 8, "rgba(255,80,75," + f + ")");
  }
  if (!review) {
    box(0, 0, W, 113, "#080f20");
    box(0, 697, W, 113, "#080f20");
    const pts = me?.score || 0,
      gpts = them?.score || 0,
      gap = pts - gpts;
    head(run.name, 53, 42, 31, cyan, "left", 179);
    head(fmt(pts), 52, 83, 48);
    head(ghost.name, 1385, 42, 31, gold, "right", 183);
    head(fmt(gpts), 1384, 83, 48, snow, "right");
    label(
      ghost.bot ? "TRAINING GHOST" : "CHAMPION",
      1172,
      43,
      gold,
      "right",
      13,
    );
    const sec = Math.ceil((END - time) / 1000);
    head(
      "00:" + String(sec).padStart(2, "0"),
      720,
      52,
      67,
      sec <= 5 ? red : snow,
      "center",
    );
    label(
      gap === 0
        ? "TIED"
        : fmt(Math.abs(gap)) + (gap > 0 ? " AHEAD" : " BEHIND"),
      720,
      96,
      gap < 0 ? gold : cyan,
      "center",
    );
    let max = Math.max(pts, gpts, 500);
    for (let j = 0; j < 2; j++) {
      box(218 + j * 628, 75, 376, 10, "#233349");
      let w = (376 * (j ? gpts : pts)) / max;
      box(j ? 1222 - w : 218, 75, w, 10, j ? gold : cyan);
    }
    for (let j = 0; j < 3; j++) {
      box(j * 481, 692, 478, 5, "#2e3b54");
      box(j * 481, 692, 478 * clamp(time / 15000 - j), 5, j === 2 ? red : cyan);
    }
    label("0" + (phase + 1) + " / 03", 55, 734, dim);
    head(stage[phase], 54, 767, 40, phase === 2 ? red : cyan);
    head(hints[phase].toUpperCase(), 720, 753, 38, snow, "center");
    if (phase === 1) {
      label("ON TARGET", 1127, 734, dim, "center");
      head((run.track / 10).toFixed(1) + " s", 1127, 767, 34, cyan, "center");
    } else {
      label("COMBO", 1127, 734, dim, "center");
      head(
        "×" +
          (me?.combo && me.id >= w.id - 1 && !(w.id === 16 && me.id === 15)
            ? me.combo
            : 0),
        1127,
        767,
        34,
        cyan,
        "center",
      );
    }
    if (!audience) button(1252, 729, 137, 46, "PAUSE", pause);
    if (time % 15000 < 1800) {
      c.save();
      c.globalAlpha = clamp((1800 - (time % 15000)) / 420);
      head(
        phase === 0
          ? "CLICK"
          : phase === 1
            ? "HOLD + FOLLOW"
            : "AVOID THE RED ×",
        720,
        145,
        32,
        phase === 2 ? red : cyan,
        "center",
      );
      c.restore();
    }
  }
  window.drawDemoTags?.(p, rival, phase === 1 ? tracking(time) : w, review);
  if (!audience || review) {
    cross(p.x, p.y, 18, "#041422");
    cross(p.x, p.y, 16, snow);
  } else cross(p.x, p.y, 20, cyan);
}
function statValues(r) {
  const hits = r.events.filter((e) => e.type === "hit" && e.id < 16),
    speed = hits.length
      ? Math.round(
          hits.reduce((s, e) => s + e.t - waves[e.id].start, 0) / hits.length,
        )
      : 0;
  return {
    speed,
    precision: Math.round((100 * r.hits) / (r.shots || 1)),
    track: Math.round(r.track / 1.5),
    discipline: Math.round(((18 - r.baits) / 18) * 100),
  };
}
function results() {
  c.drawImage(arena, 0, 0);
  const r = run,
    m = statValues(r),
    gap = r.score - ghost.score;
  let title = win
    ? gap <= 0
      ? "FIRST RECORD"
      : "NEW CHAMPION"
    : gap > 0
      ? "GHOST BEATEN"
      : gap === 0
        ? "DEAD HEAT"
        : "RUN COMPLETE";
  label("CLUTCH   /   RESULTS", 72, 55, cyan);
  head(title, 68, 137, 92, win ? cyan : snow);
  head(fmt(r.score), 70, 245, 101, snow);
  head(r.name, 340, 223, 39, cyan, "left", 259);
  label((gap > 0 ? "+" : "") + fmt(gap) + " VS " + ghost.name, 342, 265, gold);
  const stats = [
    [
      "FLICK TIME",
      m.speed ? m.speed + " ms" : "—",
      m.speed ? clamp((900 - m.speed) / 700) : 0,
    ],
    ["ACCURACY", m.precision + "%", m.precision / 100],
    ["TRACKING", m.track + "%", m.track / 100],
    ["BAITS HIT", r.baits + " / 18", m.discipline / 100],
  ];
  for (let i = 0; i < 4; i++) {
    let y = 346 + i * 61;
    label(stats[i][0], 77, y, dim);
    box(259, y - 5, 259, 10, "#314055");
    box(259, y - 5, 259 * stats[i][2], 10, i === 3 && r.baits ? red : cyan);
    head(stats[i][1], 643, y - 2, 31, snow, "right");
  }
  const style =
    !r.hits && !r.track
      ? "ROOKIE"
      : m.track >= 90
        ? "THE MACHINE"
        : m.precision >= 92 && r.hits >= 14
          ? "THE SNIPER"
          : m.speed > 0 && m.speed < 380
            ? "GUNSLINGER"
            : r.baits >= 4
              ? "RISK TAKER"
              : "THE CHALLENGER";
  head(style, 73, 613, 45, gold);
  label("BEST COMBO  ×" + r.best, 645, 617, dim, "right");
  const a = clamp(focusTime - 1375, 0, END - 2200),
    rt = a + Math.min(2199, ((now - since) % 5200) * 0.5);
  const x = 712,
    y = 184,
    scale = 656 / W;
  label("HIGHLIGHT   /   0.5× REPLAY", x, y - 33, red);
  label("● REC", 1368, y - 33, snow, "right");
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  field(rt, true);
  c.restore();
  box(x, y + 369, 656, 3, "#3c5168");
  box(x, y + 369, (656 * (rt - a)) / 2200, 3, red);
  head(
    r.baits
      ? "CAUGHT BY A DECOY"
      : r.hits
        ? "BEST SHOT"
        : r.track
          ? "TRACKING LOCK"
          : "LAST CHANCE",
    x,
    604,
    36,
  );
  label("YOU", 1232, 607, cyan, "right");
  label("GHOST", 1367, 607, gold, "right");
  button(75, 691, 337, 76, "PLAY AGAIN", start, true);
  button(432, 691, 236, 76, "LEADERBOARD", () => go("ranks"));
  button(688, 691, 167, 76, "NEXT PLAYER", home);
  button(875, 691, 214, 76, "SAVE CARD", () => saveCard(style, stats));
  label(
    !saveOK
      ? "SESSION ONLY"
      : r.shots || r.track
        ? "SAVED LOCALLY"
        : "NO SHOTS",
    1368,
    711,
    dim,
    "right",
    13,
  );
  const seconds = Math.max(0, Math.ceil((handoffMs - (now - since)) / 1000));
  label("LOBBY IN " + seconds + "s", 1368, 747, cyan, "right", 15);
}
function saveCard(style, stats) {
  const card = cached(() => {
    c.drawImage(sky, 0, 0);
    logo();
    box(0, 550, W, 260, navy);
    label("45 SEC   /   PERSONAL SCORECARD", 80, 153, cyan, "left", 19);
    head(run.name, 72, 236, 110, snow, "left", 706);
    head(fmt(run.score) + " PTS", 70, 365, 145, cyan, "left", 711);
    head(style, 78, 493, 64, gold);
    for (let j = 0; j < 4; j++) {
      let x = 82 + 341 * j;
      label(stats[j][0], x, 624, dim, "left", 18);
      head(stats[j][1], x, 692, 73);
      box(x, 748, 248, 8, "#344159");
      box(x, 748, 248 * stats[j][2], 8, j === 3 && run.baits ? red : cyan);
    }
    box(0, 550, W, 3, cyan);
  });
  const link = document.createElement("a");
  link.download = "Clutch-" + run.score + ".png";
  link.href = card.toDataURL();
  link.click();
}
function ranking() {
  c.drawImage(arena, 0, 0);
  head("TODAY’S LEADERS", 89, 98, 76);
  label("LOCAL  /  TOP 8 RUNS", 1344, 108, cyan, "right");
  const columns = [107, 245, 694, 903, 1113, 1316];
  ["RANK", "PLAYER", "HITS", "BAITS", "TRACK", "SCORE"].forEach((s, i) =>
    label(s, columns[i], 192, dim, i < 2 ? "left" : "right"),
  );
  if (!table.ranks.length) {
    head("BE THE FIRST TO PLAY", 720, 417, 65, cyan, "center");
    label(
      "TRAINING GHOST  /  KITSUNE  " + fmt(bot.score),
      720,
      486,
      gold,
      "center",
    );
  }
  table.ranks.forEach((r, j) => {
    let y = 249 + 53 * j;
    box(89, y - 23, 1255, 47, j === 0 ? "#353229" : "#0e1b2c");
    [
      "#" + (j + 1),
      r.name,
      r.hits,
      r.baits,
      r.tracking + "%",
      fmt(r.score),
    ].forEach((s, i) =>
      head(
        String(s),
        columns[i],
        y - 1,
        30,
        !j ? gold : i === 5 ? cyan : snow,
        i < 2 ? "left" : "right",
      ),
    );
  });
  if (before === "results") button(91, 703, 271, 66, "NEXT PLAYER", home, true);
  else button(91, 703, 271, 66, "PLAY NOW", start, true);
  button(381, 703, 225, 66, "BACK", back);
}
const channel =
  "BroadcastChannel" in window ? new BroadcastChannel("clutch-1") : null;
let lastSent = -999,
  sendAll = true,
  lastSeen = 0,
  spectatorState;
if (channel)
  channel.onmessage = (e) => {
    const d = e.data;
    if (audience && d.state) {
      spectatorState = d;
      lastSeen = performance.now();
      if ("ghost" in d) ghost = d.ghost;
      if ("run" in d) run = d.run;
      if (d.ranks) table.ranks = d.ranks;
      if (d.diff && run) {
        run.path.push(...d.diff.path);
        run.events.push(...d.diff.events);
        run.track = d.diff.track;
      }
    } else if (d.subscribe) sendAll = true;
  };
let sentPath = 0,
  sentEvents = 0;
function broadcast() {
  if (!channel || (!sendAll && now - lastSent < 50)) return;
  const msg = { state, t, ptr, win, focusTime, ms: now - since };
  if (sendAll) {
    Object.assign(msg, { run, ghost, ranks: table.ranks });
    sendAll = false;
  } else if (run)
    msg.diff = {
      path: run.path.slice(sentPath),
      events: run.events.slice(sentEvents),
      track: run.track,
    };
  if (run) {
    sentPath = run.path.length;
    sentEvents = run.events.length;
  }
  channel.postMessage(msg);
  lastSent = now;
}
function watch() {
  const w = window.open(
    new URL("?audience", location.href).href,
    "clutchLive",
    "width=1200,height=675",
  );
  if (w) w.focus();
  else alert("Allow pop-ups to open the spectator screen.");
}
function go(s) {
  before = state;
  state = s;
  since = now;
  sendAll = true;
  nameBox.style.display = s === "menu" ? "block" : "none";
  if (s !== "menu") canvas.focus();
}
function home() {
  // Play Again calls start directly. A lobby transition hands off the station.
  nameBox.value = "";
  run = ghost = null;
  showGhost = true;
  t = focusTime = beat = 0;
  win = false;
  refresh();
  go("menu");
  ptr.down = false;
}
function back() {
  if (before === "results") go("results");
  else home();
}
function toggle() {
  muted = !muted;
  store(key + "mute", muted ? "1" : "0");
  audioInit();
  fx("start");
}
function start() {
  refresh();
  const name = nameBox.value.trim().toUpperCase().slice(0, 10) || "PLAYER";
  nameBox.value = name;
  ghost = table.champ || bot;
  run = makeRun(name);
  win = false;
  t = 0;
  stageCue = -4;
  beat = 0;
  ptr.down = false;
  go("count");
  fx("start");
}
function finish() {
  advance(run, END);
  t = END;
  refresh();
  win = run.score > (table.champ?.score ?? 0);
  if (win || (!table.champ && run.score > 0)) table.champ = run;
  const m = statValues(run);
  if (run.shots || run.track) {
    table.ranks.push({
      name: run.name,
      score: run.score,
      hits: run.hits,
      baits: run.baits,
      tracking: m.track,
    });
    table.ranks.sort((a, b) => b.score - a.score);
    table.ranks = table.ranks.slice(0, 8);
    store(key, JSON.stringify(table));
  }
  const best = run.events
    .filter((e) => e.type === "hit")
    .sort((a, b) => b.points - a.points)[0];
  focusTime =
    run.events.find((e) => e.type === "bait")?.t ??
    best?.t ??
    run.events.at(-1)?.t ??
    END - 800;
  go("results");
  fx("end");
}
function pause() {
  if (state === "play") {
    pausedAt = t;
    ptr.down = false;
    push(run, t, ptr, true);
    go("pause");
  }
}
function resume() {
  go("play");
  since = now - pausedAt;
  ptr.down = false;
}
function update() {
  const waiting = state === "results" || (state === "ranks" && before === "results");
  if (waiting && now - since >= handoffMs) {
    home();
    buttons = [];
    return;
  }
  if (state === "count") {
    const k = Math.floor((now - since) / 1000) - 3;
    if (k >= 0) {
      state = "play";
      sendAll = true;
      since += 3000;
      fx("go");
      stageCue = 0;
    } else if (k !== stageCue) {
      stageCue = k;
      fx("tick");
    }
  }
  if (state !== "play") return;
  t = courseTime(now - since);
  if (t >= END) {
    finish();
    return;
  }
  const phase = Math.floor(t / 15000);
  if (phase !== stageCue) {
    stageCue = phase;
    fx("phase");
  }
  push(run, t, ptr);
  let old = run.track;
  advance(run, t);
  if (run.track > old && run.track % 3 === 0) fx("lock");
  if (ac && !muted && beat <= Math.floor(t / 125)) {
    beat = Math.floor(t / 125);
    music(ac, bus, ac.currentTime, beat++);
  }
}
function ui() {
  if (state === "menu") lobby();
  if (state === "ranks") ranking();
  if (state === "count") {
    c.drawImage(arena, 0, 0);
    label("GET READY   /   01 FLICK", 720, 174, cyan, "center", 20);
    head(
      String(Math.max(1, 3 - Math.floor((now - since) / 1000))),
      720,
      380,
      274,
      snow,
      "center",
    );
    arc(
      720,
      403,
      171,
      cyan,
      6,
      -Math.PI / 2,
      Math.PI * 1.5 - (6.283 * ((now - since) % 1000)) / 1000,
    );
    head("CLICK THE CYAN TARGETS", 720, 638, 48, snow, "center");
    label(
      "VS " + ghost.name + "   /   " + fmt(ghost.score) + " PTS",
      720,
      704,
      gold,
      "center",
    );
  }
  if (state === "play") field(t);
  if (state === "pause") {
    field(t);
    buttons = [];
    box(0, 0, W, H, "#070c1cdb");
    head("PAUSED", 720, 279, 100, snow, "center");
    button(560, 374, 320, 72, "RESUME", resume, true);
    button(
      560,
      461,
      320,
      56,
      showGhost ? "HIDE GHOST" : "SHOW GHOST",
      () => (showGhost = !showGhost),
    );
    button(560, 534, 320, 56, "QUIT TO HOME", home);
  }
  if (state === "results") results();
}
function frame(ms) {
  now = Math.max(ms, now);
  buttons = [];
  if (audience) {
    if (!spectatorState || ms - lastSeen > 3200) {
      ranking();
      if (ms - lastSeen > 1000) {
        channel?.postMessage({ subscribe: true });
        lastSeen = ms;
        spectatorState = null;
      }
    } else {
      const d = spectatorState;
      state = d.state;
      t = d.t;
      ptr = d.ptr;
      win = d.win;
      focusTime = d.focusTime;
      since = ms - d.ms;
      if (["count", "play", "pause", "results"].includes(state) && run && ghost)
        ui();
      else ranking();
    }
    box(0, 680, W, 130, "#081123");
    label("LIVE   /   TOP 3", 67, 739, cyan);
    table.ranks
      .slice(0, 3)
      .forEach((r, i) =>
        head(
          "#" + (i + 1) + "  " + r.name + "   " + fmt(r.score),
          321 + i * 360,
          738,
          30,
          i ? snow : gold,
          "left",
          330,
        ),
      );
    if (!table.ranks.length) head("FIRST CHALLENGER WANTED", 328, 739, 32);
    buttons = [];
  } else {
    update();
    ui();
    broadcast();
    canvas.style.cursor =
      state === "play" ? "none" : buttons.some(hit) ? "pointer" : "default";
  }
}
function move(e) {
  const rect = canvas.getBoundingClientRect();
  ptr.x = clamp((e.clientX - rect.left) / rect.width) * W;
  ptr.y = clamp((e.clientY - rect.top) / rect.height) * H;
}
function down() {
  const btn = buttons.find(hit);
  if (btn) {
    btn.action();
    buttons = [];
    ui();
    return;
  }
  if (state === "play") {
    ptr.down = true;
    push(run, t, ptr, true);
    const e = shoot(run, t, ptr);
    if (e) fx(e.type);
  }
}
if (!audience) {
  canvas.onpointermove = move;
  canvas.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    move(e);
    canvas.setPointerCapture(e.pointerId);
    audioInit();
    now = performance.now();
    update();
    down();
  };
  window.onpointerup = window.onpointercancel = (e) => {
    if (e.isPrimary) {
      if (state === "play") {
        now = performance.now();
        update();
      }
      ptr.down = false;
      if (state === "play") push(run, t, ptr, true);
    }
  };
  window.onkeydown = (e) => {
    if (e.repeat) return;
    if (e.key === "Enter" && state === "ranks" && before === "results") {
      home();
      return;
    }
    if (e.key === "Enter" && ["menu", "results", "ranks"].includes(state)) {
      audioInit();
      start();
      return;
    }
    if (document.activeElement === nameBox) return;
    if (e.key.toLowerCase() === "m") toggle();
    if (e.key === "Escape" || e.key === " ") {
      e.preventDefault();
      if (state === "play") pause();
      else if (state === "pause") resume();
      else if (state === "ranks") back();
      else if (state !== "menu") home();
    }
  };
  nameBox.onfocus = () => nameBox.select();
  document.onvisibilitychange = () => {
    if (document.hidden) {
      if (state === "play") pause();
      if (state === "count") home();
    } else if (state === "menu") refresh();
  };
  window.onstorage = () => {
    if (state === "menu" || state === "ranks") refresh();
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
}
Promise.all([
  ghostArt.decode(),
  document.fonts.load("22px Head"),
  document.fonts.load("22px Bar"),
])
  .then(() => {
    sky = cached(scenery);
    arena = cached(floor);
    document.querySelector("#loading").remove();
    if (!audience) home();
    else channel?.postMessage({ subscribe: true });
    window.loaded = true;
    function loop(ms) {
      frame(ms);
      requestAnimationFrame(loop);
    }
    if (!window.manualAnimation) requestAnimationFrame(loop);
    else frame(0);
  })
  .catch((e) => (document.querySelector("#loading").textContent = e.message));
