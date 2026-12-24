"use strict";
const W = 1440,
  H = 810,
  END = 45000,
  STEP = 100,
  clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function rng(s) {
  return () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296;
}
function tracking(t) {
  const a = (t - 15000) * 0.001;
  return {
    x: 720 + 432 * Math.sin(a * 1.15) + 95 * Math.sin(a * 2.6),
    y: 404 + 154 * Math.sin(a * 1.83) + 52 * Math.cos(a * 3.3),
    r: 65,
  };
}
function course() {
  const rand = rng(811125),
    waves = [];
  let prev = { x: 720, y: 406 };
  for (let j = 0; j < 2; j++)
    for (let i = 0, n = j ? 18 : 16; i < n; i++) {
      const start = 30000 * j + (15000 * i) / n,
        end = 30000 * j + (15000 * (i + 1)) / n;
      function pick() {
        return { x: 156 + rand() * 1128, y: 194 + rand() * 411 };
      }
      let target;
      do {
        target = pick();
      } while (dist(target, prev) < 245 || dist(target, prev) > 870);
      const traps = [];
      for (let k = 0; j && k < 1 + Math.floor(i / 6); k++) {
        let p;
        do {
          p = pick();
        } while (dist(p, target) < 175 || traps.some((q) => dist(p, q) < 157));
        traps.push({ ...p, r: 51 });
      }
      waves.push({
        ...target,
        r: j ? 47 : 52,
        start,
        end,
        traps,
        id: waves.length,
      });
      prev = target;
    }
  return waves;
}
const waves = course(),
  wave = (t) => waves.find((w) => t >= w.start && t < w.end);
function sample(arr, t) {
  if (!arr.length) return { x: 720, y: 400, down: false };
  let l = 0,
    h = arr.length - 1;
  while (l < h) {
    let m = (l + h + 1) >> 1;
    if (arr[m][0] <= t) l = m;
    else h = m - 1;
  }
  const [a, x, y, d] = arr[l],
    [b, u, v] = arr[l + 1] || arr[l],
    f = clamp((t - a) / (b - a || 1));
  return { x: x + (u - x) * f, y: y + (v - y) * f, down: !!d };
}
function makeRun(name) {
  return {
    name,
    score: 0,
    path: [],
    events: [],
    combo: 0,
    best: 0,
    track: 0,
    shots: 0,
    hits: 0,
    baits: 0,
    last: -1,
    tick: 15050,
  };
}
function push(r, t, p, force = false) {
  let last = r.path.at(-1);
  if (!last || force || t - last[0] >= 24 || last[3] !== +p.down)
    r.path.push([t, Math.round(p.x), Math.round(p.y), +p.down]);
}
function award(r, t, p, type, delta, id = -1) {
  r.score = Math.max(0, r.score + delta);
  const e = {
    t,
    x: p.x,
    y: p.y,
    type,
    points: r.score - (r.events.at(-1)?.score || 0),
    score: r.score,
    id,
    combo: r.combo,
  };
  r.events.push(e);
  return e;
}
// Subtracting a large page clock can change the last digits of a shot time.
// Three ticks per microsecond preserve thirds of a millisecond on the 30 Hz course.
function courseTime(ms) {
  return Math.round(ms * 3000) / 3000;
}
function shoot(r, t, p) {
  t = courseTime(t);
  const w = wave(t);
  if (!w || r.last === w.id) return;
  if (w.id !== r.last + 1 || w.id === 16) r.combo = 0;
  r.last = w.id;
  r.shots++;
  let type = "miss",
    value = -35;
  if (dist(w, p) <= w.r) {
    type = "hit";
    r.hits++;
    r.combo++;
    r.best = Math.max(r.best, r.combo);
    value =
      100 +
      Math.floor(50 * (1 - (t - w.start) / (w.end - w.start))) +
      Math.min(40, (r.combo - 1) * 5);
  } else {
    r.combo = 0;
    if (w.traps.some((b) => dist(b, p) <= b.r)) {
      r.baits++;
      value = -120;
      type = "bait";
    }
  }
  return award(r, t, p, type, value, w.id);
}
function advance(r, t) {
  while (r.tick <= t && r.tick < 30000) {
    const p = sample(r.path, r.tick),
      a = tracking(r.tick);
    if (p.down && dist(a, p) <= a.r) {
      r.track++;
      award(r, r.tick, p, "lock", 12);
    }
    r.tick += STEP;
  }
}
const latest = (r, t) => {
  let i = r.events.length;
  while (i && r.events[i - 1].t > t) i--;
  return r.events[i - 1];
};
function training(name = "KITSUNE", expert = false) {
  const r = makeRun(name),
    rand = rng(expert ? 555 : 223);
  r.bot = true;
  let prev = { x: 720, y: 405 },
    p = { ...prev, down: false };
  const turns = waves.map((w) => ({
    dt: expert ? 210 + rand() * 230 : 345 + rand() * 363,
    miss: !expert && rand() < 0.28,
    side: rand() * 2 - 1,
  }));
  for (let t = 0; t < END; t += 25) {
    let w = wave(t),
      fire = false;
    if (w) {
      const c = turns[w.id],
        dt = t - w.start;
      if (dt < 25) prev = p;
      const q = c.miss && w.traps.length ? w.traps[0] : w;
      let f = clamp((dt - 95) / (c.dt - 100));
      f = f * f * (3 - 2 * f);
      p = {
        x:
          prev.x +
          (q.x - prev.x + (c.miss && !w.traps.length ? 79 : 22 * c.side)) * f,
        y:
          prev.y +
          (q.y - prev.y + 17 * c.side) * f +
          24 * Math.sin(f * Math.PI),
        down: dt >= c.dt && dt < c.dt + 70,
      };
      fire = p.down && r.last !== w.id;
    } else {
      const a = tracking(t - (expert ? 31 : 100));
      p = {
        x: a.x + Math.sin(t * 0.004) * (expert ? 13 : 45),
        y: a.y + Math.cos(t * 0.007) * (expert ? 15 : 37),
        down: t > 15300,
      };
    }
    push(r, t, p);
    advance(r, t);
    if (fire) shoot(r, t, p);
  }
  return r;
}
if (typeof module !== "undefined")
  module.exports = {
    waves,
    training,
    shoot,
    makeRun,
    push,
    advance,
    sample,
    tracking,
    latest,
  };
