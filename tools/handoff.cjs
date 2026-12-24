// Render the last 25 seconds from the live browser game in a fresh profile.
// Run in the project root with Chrome, playwright-core, ffmpeg and the game server.
const { chromium } = require("playwright-core");
const { spawn } = require("node:child_process");
const { once } = require("node:events");
const path = require("node:path");
const fs = require("node:fs");
const dir = path.resolve(process.argv[2] || "render");
fs.mkdirSync(dir, { recursive: true });
(async () => {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({
      viewport: { width: 1440, height: 810 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.addInitScript(() => (window.manualAnimation = true));
    await page.goto(process.env.CLUTCH_URL || "http://127.0.0.1:19457/");
    await page.waitForFunction(() => window.loaded);
    await page.addScriptTag({ path: "tools/demo-path.js" });
    await page.evaluate(() => {
      const check = (ok, msg) => {
        if (!ok) throw Error(msg);
      };
      const nova = demoHands(false),
        echo = demoHands(true);
      run = nova.r;
      ghost = bot;
      finish();
      home();
      nameBox.value = "ECHO";
      now = 3000;
      start();
      // Play the full trace to let finish() promote Echo in browser storage.
      function play(p, ms) {
        const held = ptr.down;
        ptr = { ...p };
        now = ms;
        update();
        if (p.down && !held) down();
      }
      echo.pts.forEach((p, k) => play(p, 6000 + (k * 1000) / 30));
      frame(51000);
      check(
        state === "results" && run.score === 6079 && ghost.score === 5896,
        "Mismatched first round",
      );
      const champ = JSON.stringify(run);
      const smooth = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x));
      const travel = (a, b, u, arc = 0) => {
        u = smooth(u);
        return {
          x: a.x + (b.x - a.x) * u,
          y: a.y + (b.y - a.y) * u + arc * Math.sin(u * Math.PI),
          down: false,
        };
      };
      const at = (x, y) => ({ x, y });
      const moves = [
        [55.7, 874, 526],
        [56.66, 574, 725],
        [57.32, 574, 725],
        [58.3, 421, 249],
        [58.7, 421, 249],
        [59.5, 303, 734],
        [60.05, 303, 734],
        [60.65, 185, 528],
        [61.9, 185, 528],
        [62.5, 529, 514],
        [63, 529, 514],
      ];
      const arrow = (p) => {
        const { x, y } = p;
        poly(
          [
            x,
            y,
            x + 3,
            y + 32,
            x + 11,
            y + 24,
            x + 18,
            y + 38,
            x + 25,
            y + 34,
            x + 18,
            y + 21,
            x + 30,
            y + 20,
          ],
          snow,
          navy,
          2.2,
        );
      };
      const halo = (x, y, w, h, col, opacity) => {
        c.save();
        c.globalAlpha = clamp(opacity);
        c.strokeStyle = col;
        c.lineWidth = 3;
        c.shadowBlur = 18;
        c.shadowColor = col;
        c.strokeRect(x, y, w, h);
        c.restore();
      };
      // Kai follows a separate input script. The ghost remains the saved Echo run.
      const delays = [625, 292, 610, 340, 650, 275, 550, 340];
      const aim = (j) =>
        j < 0
          ? at(616, 510)
          : at(
              waves[j].x + (j % 2 ? -27 : 19),
              waves[j].y + (j % 3 ? -19 : 23),
            );
      function kai(ms) {
        const w = wave(ms),
          j = w.id,
          age = ms - w.start,
          delay = delays[j];
        const p = travel(
          aim(j - 1),
          aim(j),
          (age - 128) / (delay - 128),
          j % 2 ? 72 : -66,
        );
        p.down = age >= delay && age < delay + 82;
        return p;
      }
      const actions = {
        1710: "LEADERBOARD",
        1800: "NEXT PLAYER",
        1890: "PLAY NOW",
      };
      window.snapshot = () => ({
        state,
        name: run.name,
        rival: ghost.name,
        record: ghost.score,
        recordMatches: JSON.stringify(ghost) === champ,
        shots: run.shots,
        score: run.score,
        rivalScore: latest(ghost, t).score,
        shotsAt: run.events.map((e) => e.t),
      });
      window.renderEnd = (i) => {
        const s = i / 30;
        now = (i * 1000) / 30;
        if (s >= 55.7 && s <= 63) {
          const j = moves.findIndex((m) => m[0] >= s),
            [v, x, y] = moves[j],
            [u, a, b] = moves[Math.max(0, j - 1)];
          ptr = travel(at(a, b), at(x, y), (s - u) / (v - u || 1));
        }
        if (actions[i]) {
          check(
            buttons.find(hit)?.title === actions[i],
            actions[i] + " not found",
          );
          down();
        }
        if (i === 1800)
          check(
            !nameBox.value && state === "menu" && table.champ.name === "ECHO",
            "Lobby reset",
          );
        if (i === 1821) nameBox.focus();
        if (i === 1827 || i === 1833 || i === 1840)
          nameBox.value += { 1827: "K", 1833: "A", 1840: "I" }[i];
        if (i === 1890)
          check(
            run.name === "KAI" &&
              run.score === 0 &&
              JSON.stringify(ghost) === champ,
            "Ghost mismatch",
          );
        if (i >= 1980 && i < 2175) play(kai(((i - 1980) * 1000) / 30), now);
        if (i < 2175) frame(now);
        else {
          c.drawImage(arena, 0, 0);
          box(0, 0, W, H, "#050c19a8");
        }
        if (state === "menu") {
          // The HTML input sits above the canvas. Composite its displayed text for capture.
          head(
            nameBox.value || "PLAYER",
            97,
            525,
            30,
            nameBox.value ? cyan : dim,
          );
          if (s >= 60.7 && s < 62.25 && Math.floor(s * 4) % 2 === 1)
            box(100 + nameBox.value.length * 16, 510, 2, 29, cyan);
          halo(
            994,
            514,
            378,
            101,
            gold,
            Math.min((s - 60) * 5, (63 - s) * 5) * 0.85,
          );
        }
        if (s >= 57 && s < 60) {
          halo(
            87,
            224,
            1259,
            50,
            gold,
            Math.min((s - 57) * 4, (59.45 - s) * 3),
          );
          halo(85, 697, 283, 78, cyan, Math.min((s - 59.02) * 5, (60 - s) * 6));
        }
        if (s >= 55.7 && s < 63) arrow(ptr);
        if (s >= 63 && s < 66) {
          head("KAI", 720, 78, 66, cyan, "center");
          label("NEXT CHALLENGER", 720, 126, snow, "center", 16);
        }
        if (s >= 66 && s < 72.5) {
          label("YOU", 255, 43, cyan, "left", 15);
          if (s > 67.85) {
            c.save();
            c.globalAlpha = clamp((s - 67.85) * 4);
            tag(496, 121, 448, 40, "#081123ed", "#825e2a");
            label(
              "GHOST   /   ECHO’S WINNING RUN",
              720,
              142,
              gold,
              "center",
              17,
            );
            c.restore();
          }
        }
        if (s >= 72.5) {
          const d = s - 72.5;
          const u = smooth(d / 0.32);
          c.save();
          c.globalAlpha = u;
          c.translate(0, 18 * (1 - u));
          label(
            "45 SECONDS    /    ONE LOCAL CHAMPION",
            720,
            205,
            gold,
            "center",
            19,
          );
          head("CLUTCH", 720, 357, 206, cyan, "center");
          head("CAN YOU BEAT ECHO’S GHOST?", 720, 530, 61, snow, "center");
          line(527, 592, 625, 592, "#796643", 2);
          line(815, 592, 913, 592, "#796643", 2);
          head("6,079 PTS", 720, 593, 37, gold, "center");
          c.restore();
        }
        if (s > 75.4)
          box(0, 0, W, H, "rgba(4,8,18," + clamp((s - 75.4) / 0.565) + ")");
        return canvas.toDataURL("image/jpeg", 0.96).split(",")[1];
      };
    });
    const enc = spawn(
      process.env.FFMPEG || "ffmpeg",
      [
        "-y",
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
        "16",
        "-preset",
        "veryfast",
        "-threads",
        "5",
        path.join(dir, "end.mp4"),
      ],
      { stdio: ["pipe", "inherit", "inherit"] },
    );
    const done = once(enc, "exit");
    try {
      for (let i = 1530; i < 2280; i++) {
        const jpg = Buffer.from(
          await page.evaluate((i) => window.renderEnd(i), i),
          "base64",
        );
        if (
          [
            1550, 1700, 1740, 1789, 1810, 1849, 1885, 1923, 1988, 2000, 2036,
            2047, 2103, 2140, 2170, 2215,
          ].includes(i)
        )
          fs.writeFileSync(path.join(dir, i + ".jpg"), jpg);
        if (!enc.stdin.write(jpg)) await once(enc.stdin, "drain");
      }
    } finally {
      enc.stdin.end();
    }
    if ((await done)[0] || errors.length)
      throw Error("Render failed " + errors);
    const result = await page.evaluate(() => window.snapshot());
    if (!result.recordMatches || result.shots < 6)
      throw Error("Incomplete handoff");
    console.log(result);
    fs.writeFileSync(
      path.join(dir, "handoff.json"),
      JSON.stringify(result, null, 2),
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
