---
name: new-obstacle
description: Add a new obstacle or pattern to Fox Trails. Use when somebody has an idea for something to jump over, slide under, ride on or run around.
---

# A new obstacle

Easy way: a new pattern made of things that exist. A small model did this on its first try (the pattern `logpile`).

1. Open `src/trails/rules.mjs` and read `PATTERNS`. Copy the one that is most like your idea.
2. Give it: `about` (plain words), `teaches` (one word), `needs` (what must be known before), `ask` (0 easy to 1 hard) and `make`, which calls `add(kind, meters, x, more)` and gives back its length in meters.
3. Distances are always a part of `v`, the speed. Then the pattern is fair at every speed. `beat(v,P.t)` is the way between two demands.
4. Things you can put down: berry, log, branch, rock, thorns, gap, pad, plank, spring, hedge, mud, ice, wind, roller, crosser, wall, kit, tunnel, steam, lift.
5. Name it in `fresh` of a land in `src/trails/worlds.mjs`, at the end of the list.
6. Prove it: `node --test --test-name-pattern="long things|dangerous" tests/trails.test.mjs`
7. Ask for a trail with it: `node works/works.mjs one trails 63 --dry`

Hard way: a new thing with its own law. Then you also need a line in `step()` of `src/trails/rules.mjs`, a shape in `src/trails/scene.mjs` (`OWN` and `NAME`), a sound in `src/trails/sound.mjs`, a hint in `NEED`, `SAY` and `TRIP` of `src/trails/app.mjs`, and a test that shows it stops somebody who does nothing.

Never forget: old trails must stay as they were. If the test player gets a new plan, give it only near your new thing.
