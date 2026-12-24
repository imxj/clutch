// Run from the game directory with playwright-core, Chrome and ffmpeg installed.
const { chromium } = require("playwright-core"),
  fs = require("node:fs"),
  { spawn, spawnSync } = require("node:child_process"),
  { once } = require("node:events"),
  os = require("node:os"),
  path = require("node:path");
const ff = process.env.FFMPEG || "ffmpeg",
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "clutch-video-")),
  rate = 30,
  total = 64;
(async () => {
  const b = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const pg = await b.newPage({ viewport: { width: 1440, height: 810 } });
    pg.on("pageerror", console.error);
    await pg.addInitScript(() => (window.manualAnimation = true));
    await pg.goto(process.env.CLUTCH_URL || "http://127.0.0.1:19457");
    await pg.waitForFunction(() => window.loaded);
    await pg.addScriptTag({ path: "tools/demo-path.js" });
    await pg.evaluate(() => {
      const a = demoHands(false),
        b = demoHands(true);
      run = a.r;
      ghost = bot;
      finish();
      home();
      nameBox.value = "ECHO";
      ptr = { x: 360, y: 512, down: false };
      window.drawFilm = (i) => {
        const s = i / 30;
        if (i === 90) {
          now = s * 1000;
          start();
        }
        if (i >= 180 && i < 1530) {
          const k = i - 180,
            p = b.pts[k];
          ptr = p;
          now = 6000 + (k * 1000) / 30;
          update();
          if (p.down && !b.pts[k - 1]?.down) down();
        }
        if (i === 1710) go("ranks");
        if (i === 1800) go("menu"); // Keep the completed trace for the film mix and end title.
        frame((i * 1000) / 30);
        if (state === "menu") head("ECHO", 97, 525, 30);
        if (i >= 1800) {
          box(0, 0, W, H, "#030b1dd1");
          head("CLUTCH", 720, 319, 196, cyan, "center");
          head("YOU ARE THE GHOST TO BEAT.", 720, 475, 61, snow, "center");
          label(
            "ECHO   /   " + fmt(run.score) + " PTS     •     NEW CHAMPION",
            720,
            558,
            gold,
            "center",
            18,
          );
        }
        const cues = [
          [8.1, 12.6, "GOLD = THE PREVIOUS CHAMPION’S MOUSE PATH", gold],
          [
            13.7,
            18.6,
            "ONE SHOT PER TARGET   /   FAST HITS BUILD YOUR COMBO",
            cyan,
          ],
          [23.1, 28, "STAY ON TARGET TO SCORE EVERY 100 MS", cyan],
          [29.4, 34.7, "SAME COURSE   /   TWO INDEPENDENT SCORES", gold],
          [38.1, 42.7, "DECOYS COST 120 POINTS AND BREAK YOUR COMBO", red],
          [46, 50.9, "FINAL FIVE SECONDS", gold],
        ];
        for (let [a, z, str, col] of cues)
          if (s > a && s < z) {
            c.save();
            c.globalAlpha = clamp(Math.min((s - a) * 6, (z - s) * 6));
            label(str, 720, 140, col, "center", 16);
            c.restore();
          }
        if (s < 0.4 || s > 63.35)
          box(
            0,
            0,
            W,
            H,
            "rgba(4,8,18," +
              clamp(s < 1 ? 1 - s / 0.4 : (s - 63.35) / 0.65) +
              ")",
          );
        return canvas.toDataURL("image/jpeg", 0.94).split(",")[1];
      };
      window.getMix = async () => {
        const ctx = new OfflineAudioContext(1, 64000 * 48, 48000),
          out = ctx.createGain(),
          drums = ctx.createGain();
        drums.gain.value = 0.55;
        drums.connect(out);
        out.gain.value = 0.75;
        out.gain.setValueAtTime(0.75, 63);
        out.gain.linearRampToValueAtTime(0, 64);
        out.connect(ctx.destination);
        for (let j = 0; j < 512; j++) {
          const s = j / 8;
          music(ctx, drums, s, j);
          if (j % 4 === 0 && s > 4 && s < 51) {
            const base = [220, 164.81, 261.63, 196][Math.floor(j / 16) % 4];
            const f =
              base * [1, 1.5, 2, 1.5, 1, 1.25, 1.5, 2][Math.floor(j / 4) % 8];
            tone(ctx, drums, s, f, f * 1.005, 0.47, 0.086, "sine");
          }
        }
        for (let i = 3; i <= 5; i++) effect(ctx, out, i, "tick");
        for (let [s, key] of [
          [6, "go"],
          [21, "phase"],
          [36, "phase"],
          [51, "end"],
          [57, "start"],
          [60, "end"],
        ])
          effect(ctx, out, s, key);
        for (let j = 0; j < 5; j++) effect(ctx, out, 46 + j, "tick");
        let lock = 0;
        for (let e of run.events)
          if (e.type !== "lock" || ++lock % 3 === 0)
            effect(ctx, out, 6 + e.t / 1000, e.type);
        let mix = (await ctx.startRendering()).getChannelData(0),
          buf = new Int16Array(mix.length);
        for (let i = 0; i < buf.length; i++)
          buf[i] = Math.round(32767 * Math.tanh(mix[i] * 1.9));
        let bytes = new Uint8Array(buf.buffer),
          s = "";
        for (let i = 0; i < bytes.length; i += 16384)
          s += String.fromCharCode(...bytes.subarray(i, i + 16384));
        return btoa(s);
      };
    });
    const enc = spawn(
      ff,
      [
        "-loglevel",
        "error",
        "-f",
        "image2pipe",
        "-framerate",
        "30",
        "-vcodec",
        "mjpeg",
        "-i",
        "pipe:0",
        "-vf",
        "scale=1920:1080:flags=lanczos:out_color_matrix=bt709,format=yuv420p",
        "-colorspace",
        "bt709",
        "-c:v",
        "libx264",
        "-crf",
        "17",
        "-preset",
        "veryfast",
        "-threads",
        "5",
        dir + "/film.mp4",
      ],
      { stdio: ["pipe", "inherit", "inherit"] },
    );
    const done = once(enc, "exit");
    console.log(dir);
    for (let i = 0; i < rate * total; i++) {
      const jpg = Buffer.from(
        await pg.evaluate((i) => window.drawFilm(i), i),
        "base64",
      );
      if ([0, 40, 162, 250, 700, 1240, 1555, 1730, 1850].includes(i))
        fs.writeFileSync(dir + "/" + i + ".jpg", jpg);
      if (!enc.stdin.write(jpg)) await once(enc.stdin, "drain");
      if (i % 240 === 0) console.log(i);
    }
    enc.stdin.end();
    console.log(
      await pg.evaluate(() => [
        run.score,
        ghost.score,
        run.hits,
        run.track,
        run.baits,
      ]),
    );
    const pcm = Buffer.from(await pg.evaluate(() => window.getMix()), "base64");
    fs.writeFileSync(dir + "/mix.raw", pcm);
    if ((await done)[0]) throw Error("encode failed");
    const mux = spawnSync(
      ff,
      [
        "-y",
        "-loglevel",
        "error",
        "-i",
        dir + "/film.mp4",
        "-f",
        "s16le",
        "-ar",
        "48000",
        "-ac",
        "1",
        "-i",
        dir + "/mix.raw",
        "-c:v",
        "copy",
        "-c:a",
        "aac",
        "-b:a",
        "160k",
        "-movflags",
        "+faststart",
        "Clutch-Demo-64s.mp4",
      ],
      { stdio: "inherit" },
    );
    if (mux.status) throw Error("mux failed");
  } finally {
    await b.close();
  }
})();
