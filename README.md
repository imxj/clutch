# Clutch · Beat the Ghost

**[Play Clutch](https://imxj.github.io/clutch/)** · [Judge instructions](submission/Testing-instructions.md) · [WebStorm development notes](AI_SHOWCASE.md) · [中文说明](README.zh-CN.md)

Can you beat the last visitor’s best run? Take the mouse for 45 seconds. The white crosshair is yours. The gold diamond replays the local champion’s aim, shot by shot. Set a new record and the next visitor races you.

[![Open Clutch in your browser](Clutch-Preview.jpg)](https://imxj.github.io/clutch/)

## Play a round

Use a desktop browser and a mouse. Enter a nickname, then press **Enter** or select **Play Now**. No account or download is required.

| Time | Stage | How to score |
| --- | --- | --- |
| 0–15 s | Flick | Click each cyan ring once. Fast hits and streaks earn bonuses. |
| 15–30 s | Track | Hold the primary mouse button and follow the moving ring. Each tenth of a second inside earns 12 points. |
| 30–45 s | Clutch | Hit the cyan rings. Red decoys cost up to 120 points and break your streak. |

**Space** or **Esc** pauses play. **M** toggles sound. After a round, review a half-speed highlight, save a PNG scorecard or choose **Play Again** to keep your nickname.

## See the ghost change hands

1. Start in a fresh browser profile. KITSUNE is the built-in practice rival. Finish with any positive score to create the first local champion.
2. Choose **Next Player** or wait 12 seconds on the results screen. The lobby clears the nickname and keeps the winning run.
3. Enter a different name and play again in the same browser. Both players see the same targets. The ghost can hit first and you still get your shot.

The game records pointer positions, button state and score events. It interpolates the winning path and replays the score at the original pace. The daily top eight and champion stay in browser storage on that device. Clearing site data resets them. Use a nickname you are comfortable showing on the leaderboard.

For a second display, choose **Spectator** in the lobby and allow the popup. Keep the player window visible. The windows share game state through BroadcastChannel.

## Run locally

Open **Clutch.html** in Chrome for a self-contained offline game. For development or a second display, run the following from the repository root and open [localhost](http://127.0.0.1:19457/).

```sh
python3 -m http.server 19457 --bind 127.0.0.1
```

GitHub Pages serves `index.html` directly from the root of `main`. The game has no package dependencies or backend. After editing the sources, rebuild the offline file with `python3 tools/pack.py`.

## Verify the build

Run `node --test tools/engine.test.cjs` for the engine tests. For the optional browser checks, install Python Playwright and its browser binaries, start the local server and run the following commands.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium webkit
python3 tools/test-play.py chromium
python3 tools/test-play.py webkit
python3 submission/booth-check.py chromium
python3 submission/booth-check.py webkit
```

The [development notes](AI_SHOWCASE.md) document the scoring and player handoff fixes. The [record comparison](submission/evidence/handoff.json) checks that the second player in the demo faces the exact run saved by the first. Demo inputs are scripted. The game calculates the scores.

## License

The code and original artwork are available under the [MIT License](LICENSE). Barlow and Barlow Condensed retain their respective [Barlow](assets/Barlow-OFL.txt) and [Barlow Condensed](assets/BarlowCondensed-OFL.txt) SIL Open Font License notices. The demo video and narration are distributed separately and are outside this grant.
