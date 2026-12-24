"use strict";
let ac,
  bus,
  muted = false;
const notes = {
  go: [480, 720, 960],
  start: [300, 450],
  tick: [400],
  hit: [880, 1320],
  bait: [140, 74],
  miss: [175],
  phase: [440, 659, 880],
  end: [440, 550, 660, 880, 1100],
  lock: [600],
};
function tone(ctx, out, t, hz, end, dur, volume, type = "sine") {
  const o = ctx.createOscillator(),
    g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(hz, t);
  o.frequency.exponentialRampToValueAtTime(end, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volume, t + 0.005);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(out);
  o.start(t);
  o.stop(t + dur + 0.01);
}
function effect(ctx, out, t, key) {
  const short = key === "lock" || key === "hit",
    bad = key === "bait" || key === "miss";
  notes[key].forEach((f, i) =>
    tone(
      ctx,
      out,
      t + i * (short ? 0.024 : 0.082),
      f,
      f * (bad ? 0.5 : 1.1),
      short ? 0.135 : 0.31,
      key === "lock" ? 0.047 : 0.19,
      bad ? "triangle" : "sine",
    ),
  );
  if (key === "hit" || key === "bait") tone(ctx, out, t, 190, 47, 0.13, 0.32);
}
function music(ctx, out, t, n) {
  const bass = [55, 41.2, 65.4, 49][Math.floor(n / 16) % 4],
    beat = n % 16;
  if ([0, 4, 8, 12].includes(beat)) tone(ctx, out, t, 164, 37, 0.175, 0.38);
  if ([4, 12].includes(beat)) {
    tone(ctx, out, t, 250, 137, 0.14, 0.21, "triangle");
    tone(ctx, out, t, 3100, 840, 0.1, 0.045, "sawtooth");
  }
  if (n % 2 === 0 || beat === 15)
    tone(ctx, out, t, 7400, 4200, 0.045, 0.031, "square");
  if ([0, 3, 6, 8, 10, 14].includes(beat))
    tone(ctx, out, t, bass * 2, bass, 0.26, 0.21, "triangle");
  if (n % 2 === 0) {
    let f = bass * [4, 6, 8, 12, 8, 6, 12, 16][beat / 2];
    tone(ctx, out, t, f, f, 0.29, 0.067, "triangle");
    tone(ctx, out, t + 0.184, f, f, 0.22, 0.022, "sine");
  }
}
function audioInit() {
  if (!ac) {
    ac = new AudioContext();
    bus = ac.createGain();
    bus.connect(ac.destination);
  }
  if (ac.state === "suspended") ac.resume().catch(() => {});
  bus.gain.value = muted ? 0 : 0.65;
}
function fx(key) {
  if (ac && !muted) effect(ac, bus, ac.currentTime, key);
}
