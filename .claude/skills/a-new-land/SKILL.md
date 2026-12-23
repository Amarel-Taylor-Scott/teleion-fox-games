---
name: a-new-land
description: Add a new land to Fox Trails with its own light, plants, letters and 25 trails. Use when somebody wants a new world, season or place in the runner.
---

# A new land

1. Copy the last entry in `src/trails/worlds.mjs`. A land has a name, one line about it, colors, plants, something in the air, who writes, who gets the letters, five usual letters.
2. `fresh` names the patterns the land is about, two or three. If one of them is new, see the skill `new-obstacle`.
3. Colors: `sky` is above, at the edge, and the light of the sun. Keep the path clearly brighter or darker than the ground, or nobody sees the way.
4. Plants must exist: `near`, `far` and `small` take names from `src/packs/nature.json` and `src/packs/basin.json`.
5. Letters: read the skill `write-for-players`.
6. Ask what the engines will be asked: `node works/works.mjs order trails 400`, with the number of your first new trail
7. Make its 25 trails and write them in: see the skill `make-trails`.
8. Look at three trails of it with your own eyes, early, middle and last.
