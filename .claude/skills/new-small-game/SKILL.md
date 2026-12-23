---
name: new-small-game
description: Turn an idea into a playable small game without code, prove it over five rounds and add it to the game. Use for "make a new mini game", "more small games", or to build an entry of docs/IDEAS.md.
---

# A new small game

1. Which ideas can be built today? `node works/works.mjs game`
2. Try one: `node works/works.mjs game 16`. The compiler takes a game with that play, gives it the season and plants of the land and the law of the twist, and a test player plays five rounds on two seeds.
3. Good? Give it words first. `node works/works.mjs next ideas` asks for a name and one sentence. Say only what is really in the game. The program adds how to play.
4. Keep it: `node works/works.mjs game 16 --keep`. It goes into `src/packs/more.json`.
5. Tell the server its name: `node tools/ids.mjs .` (it writes `core/ids.json`)
6. Prove everything: `node --test tests/packs.test.mjs` and `PART=0/12 node --test tests/rounds.test.mjs` (twelve parts, 0 to 11).
7. Look at it: open the page with `#game=Idea016` at the end of the address.

Need more ideas? `node works/works.mjs one ideas 121` or raise `COUNT` in `works/domains/ideas.mjs`.

By hand: a small game is one entry in a pack. `is` names its season and the game it comes from, `set.Arena` its title, its words, its seconds, its animal, `like` (whose five rounds it uses) and `law` (`{"gravity":0.5}`, `{"wind":1.5}`). Read `Idea016` in `src/packs/more.json`.

A twist that says "needs code first" is honest. Do not fake it with words in the title.
