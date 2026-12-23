---
name: make-match-levels
description: Make, repair or replace levels of Lantern Rows, the match game, or add a new board shape or animal power. Use when somebody wants more baskets, an easier one, or a new twist in duels.
---

# Make match levels

A level is a board shape, one to three tasks and a number of moves. The engines choose the first two, the test players find the third.

1. What is there: `node works/works.mjs see rows`
2. What is asked for: `node works/works.mjs order rows 40`
3. Try one: `node works/works.mjs one rows 40 --dry`. Read `steady` and `fresh`: how often a normal player and a beginner win. `over` is the part of the moves that was left.
4. Replace one: move `works/shelf/rows/040.json` out of the folder, run the same line without `--dry`, then `node works/works.mjs ship rows`.
5. Prove it: `ROWS=26-50 node --test tests/rows.test.mjs`

New board shape: one line in `SHAPES` of `src/rows/rules.mjs`, which says what cells are missing. Then name it in `WHEN` of `works/domains/rows.mjs`: from which level on it may come.
New power for an animal: one entry in `ANIMALS` of `src/rows/rules.mjs`. The test "no animal is far stronger than another" tells you if it is fair.
Look at it: `python3 tests/rows_look.py http://localhost:8080/rows/ /tmp phone`

Luck is part of this game. Never judge a level by one try.
