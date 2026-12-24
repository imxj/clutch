# Clutch · From a single round to a shared station

Two visitors can play the same course minutes apart. They should receive the same score for the same inputs, and the second visitor should see the first visitor's ghost without inheriting their nickname.

## Development workflow

Codex prepared the changes and applied them through the WebStorm 2026.3.2 editor on macOS. The files edited in WebStorm were [engine.js](engine.js), [game.js](game.js) and [index.html](index.html). Codex ran the Node and Playwright checks and rebuilt the offline HTML from the shell. Development used WebStorm's standard trial.

## Scoring

A shot at a time bonus boundary earned either 123 or 124 points depending on when the round began. Subtracting the start time from the browser clock introduced a small rounding error. The game now rounds elapsed time to three ticks per microsecond before evaluating the shot. This preserves the thirds of a millisecond used by the 30 Hz scripted replay. A regression test varies the starting clock, and a separate test checks that shots one microsecond before and after a bonus boundary still earn different scores.

## Handoff

Play Again keeps the current nickname. Next Player clears the input, releases the pointer and discards the current run. The same reset happens after 12 seconds on results or on the leaderboard opened from results. Daily scores, the champion's recorded run and the sound setting survive. Previous nicknames can still appear on the board.

## Test evidence

The browser scripts alternated two input traces for ten rounds per engine with networking disabled after loading. The clock was advanced programmatically. These results cover the two tested traces.

| Measure | Before | After |
| --- | --- | --- |
| Trace A, 10 runs across both engines | 5,893–5,896 | 5,896 every time |
| Trace B, 10 runs across both engines | 6,077–6,079 | 6,079 every time |
| Empty nickname after returning to the lobby | 0 of 20 | 20 of 20 |

A separate real-time WebKit round with one scripted hit confirmed that the lobby reopened with a blank input and the previous champion still on the board.

Compare [Chromium before](submission/evidence/before/chromium.json) with [Chromium after](submission/evidence/chromium.json) and [WebKit before](submission/evidence/before/webkit.json) with [WebKit after](submission/evidence/webkit.json). The earlier test used Home. The updated test covers both the button and timeout from results and the leaderboard.

![Second player takes the lead](submission/evidence/round2.png)

## Reproduce

Run from the source directory with Node.js, Python, Playwright and its Chromium and WebKit browsers installed. Start the [local server](submission/Testing-instructions.md) in a separate terminal. The booth checks replace the current JSON reports and Chromium screenshots.

```sh
node --test tools/engine.test.cjs
python3 tools/test-play.py chromium
python3 tools/test-play.py webkit
python3 submission/booth-check.py chromium
python3 submission/booth-check.py webkit
```
