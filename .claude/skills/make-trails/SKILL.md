---
name: make-trails
description: Make, repair or replace levels of Fox Trails, the runner, with the five engines. Use when somebody wants more trails, an easier or harder trail, or one trail looks wrong.
---

# Make trails

A trail is a list of patterns. Engines write it, test players run it, a judge decides. You never place a log by hand.

1. See what is there: `node works/works.mjs see trails`
2. Read the order of one trail: `node works/works.mjs order trails 40`. It says how hard, how long, and what may be used.
3. Try without writing: `node works/works.mjs one trails 40 --dry`. Good means "sure" of 75 or more.
4. Other engines think differently: add `--engine=pathfinder`, `grower`, `mosaic` or `swarm`.
5. To replace trail 40, move `works/shelf/trails/040.json` out of the folder, then run `node works/works.mjs one trails 40`.
6. Many at once: `node works/works.mjs many trails 301 325 --worker=b`. Several workers may run side by side, each with its own letter and its own numbers.
7. Write them into the game: `node works/works.mjs ship trails`. This needs every trail of every land.
8. Prove it: `TRAILS=26-50 node --test tests/trails.test.mjs` for the trails you touched.

Then look. A proof is not a picture: `python3 tests/trails_look.py http://localhost:8080/trails/ /tmp audit 40`.
