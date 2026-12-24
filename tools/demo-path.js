// Two fixed input traces. The game still applies live timing, hit tests and scoring.
function demoHands(b) {
  const pts = [],
    r = makeRun(b ? "ECHO" : "NOVA"),
    rnd = rng(b ? 2372 : 417);
  let last = { x: 727, y: 430 },
    p = last;
  const config = waves.map((w, i) => ({
    dt: (b ? 340 : 296) + rnd() * 272,
    miss: (b ? [9, 21] : [24, 32]).includes(i),
    dx: 23 - rnd() * 46,
    dy: 27 - rnd() * 54,
  }));
  for (let i = 0; i < 1350; i++) {
    const t = (i * 1000) / 30,
      w = wave(t);
    if (w) {
      const j = w.id,
        k = config[j],
        age = t - w.start;
      if (age < 33.33333) last = p;
      let u = clamp((age - 121) / (k.dt - 130));
      u = u * u * (3 - 2 * u);
      const q = k.miss && w.traps.length ? w.traps[0] : w;
      p = {
        x: last.x + (q.x - last.x + (k.miss && j < 16 ? 68 : k.dx)) * u,
        y: last.y + (q.y - last.y + k.dy) * u + 43 * Math.sin(u * Math.PI),
        down: age >= k.dt && age < k.dt + 74,
      };
    } else {
      const a = tracking(t - (b ? 52 : 73));
      p = {
        x: a.x + Math.sin(t * 0.006) * (b ? 24 : 28),
        y: a.y + Math.sin(t * 0.005) * (b ? 24 : 37),
        down: t > 15340,
      };
    }
    pts.push(p);
    push(r, t, p);
    advance(r, t);
    if (w && p.down) shoot(r, t, p);
  }
  return { pts, r };
}
if (typeof module !== "undefined") module.exports = demoHands;

// Only loaded by the video renderer.
// Keep the two tags on opposite diagonals, including when both shots coincide.
function drawDemoTags(player, rival, target, review) {
  const scale = review ? 1.5 : 1,
    h = 24 * scale;
  const placed = [];
  function tagCursor(p, text, color, side, other) {
    const w = (text === "YOU" ? 52 : 76) * scale;
    const gap = 23 * scale;
    let best;
    for (const [dx, dy] of [
      [side, side],
      [side, -side],
      [-side, side],
      [-side, -side],
    ]) {
      const x = clamp(p.x + dx * gap - (dx < 0 ? w : 0), 5, W - w - 5);
      const y = clamp(p.y + dy * gap - (dy < 0 ? h : 0), 5, H - h - 5);
      const distance = (q) =>
        Math.hypot(q.x - clamp(q.x, x, x + w), q.y - clamp(q.y, y, y + h));
      let penalty = distance(p) < 21 ? 50 : 0;
      if (other && distance(other) < 21) penalty += 20;
      if (target && distance(target) < 28) penalty += 5;
      if (target && !target.traps) {
        if (distance({ x: target.x + 94, y: target.y - 40 }) < 19) penalty += 2;
        if (distance({ x: target.x, y: target.y + 92 }) < 25) penalty += 2;
      }
      if (target?.traps?.some((trap) => distance(trap) < 22)) penalty += 3;
      if (
        placed.some(
          (b) =>
            x < b.x + b.w + 5 && x + w + 5 > b.x && Math.abs(y - b.y) < h + 5,
        )
      )
        penalty += 100;
      if (!best || penalty < best.penalty) best = { x, y, w, penalty };
      if (!penalty) break;
    }
    placed.push(best);
    const { x, y } = best;
    const u = clamp(p.x, x, x + w),
      v = clamp(p.y, y, y + h);
    const angle = Math.atan2(v - p.y, u - p.x);
    line(
      p.x + 17 * Math.cos(angle),
      p.y + 17 * Math.sin(angle),
      u,
      v,
      color,
      1.5,
    );
    box(x, y, w, h, "#060d1cf5");
    c.strokeStyle = color;
    c.lineWidth = 1.4;
    c.strokeRect(x, y, w, h);
    txt(text, x + w / 2, y + h / 2, 16 * scale, color, "Bar", "center", 1.1);
  }
  tagCursor(player, "YOU", snow, 1, rival);
  if (rival) tagCursor(rival, "GHOST", gold, -1, player);
}
