# Clutch · Judge instructions

Use a desktop browser and a mouse. No sign-in is needed. Start on the [hosted game page](https://imxj.github.io/clutch/), or open Clutch.html in Chrome for an offline single-screen session. For the local multi-window demo, serve the project folder over HTTP. One option is to run the following command from the folder containing index.html and then open [the local game](http://127.0.0.1:19457/).

```sh
python3 -m http.server 19457 --bind 127.0.0.1
```

## Play a round

1. Enter a nickname and select **Play Now**. The countdown lasts three seconds. The white crosshair is yours. The gold diamond is the ghost. A fresh browser starts with KITSUNE, a built-in practice opponent.
2. **Flick** for 15 seconds. Click each cyan ring once. A fast hit earns extra points and consecutive hits build a combo.
3. **Track** for 15 seconds. Hold the primary mouse button and follow the circle. Each tenth of a second inside it earns 12 points.
4. **Clutch** for 15 seconds. Hit the cyan rings and avoid red diamonds. Hitting a decoy breaks the combo and costs up to 120 points. A regular miss costs up to 35 points. Scores cannot go below zero.
5. Inspect the results and slow-motion replay. **Save Card** downloads a PNG. **Play Again** repeats with the same nickname. Space or Escape pauses or resumes a game. M toggles sound.

## Verify player handoff

In a fresh browser profile, earn a positive score in the first round. Choose **Next Player** or wait 12 seconds on the results screen. The nickname field should be empty. Enter a different nickname and play again. You can also choose **Next Player** on the leaderboard opened from results, where a fresh 12-second timer begins. Confirm the new score starts at zero and the previous leader's name and ghost appear. The two scores advance independently. The highest local score becomes the target for later challengers. The board keeps the top eight attempts, including repeated nicknames, for the local calendar day. Use the same browser profile and origin throughout.

## Try the spectator display

From Home, select **Spectator** and allow the window to open. Move it to a second monitor or put the windows side by side. Return to the first window, keep it visible and start a game. Watch the live action and top three standings in the other window. Keep one player window open at a time. The spectator display uses communication between windows on the same browser and origin.

For an offline check, open both windows over HTTP before disconnecting the network. Play another round without reloading. Local results remain in that browser profile. No external game service or leaderboard account is required.
