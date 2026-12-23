# Teleion Games

![A small fox looks up at a tower with a lamp. Beams of light run over the woods](gallery/art/hero.jpg)

**Play now: [games.teleionlabs.com](https://games.teleionlabs.com)** Free, in your browser, no account.

A family of fox games on one small engine of our own. No game engine underneath, no build step for the game code: plain JavaScript modules and three.js.

| Game | What it is |
|---|---|
| [Saving the Fox Realms](https://games.teleionlabs.com/fox/#open=kingdom) | Nine dark towers, one small light, mirrors on every hill |
| [The Lamp on the Mountain](https://games.teleionlabs.com/fox/) | The first story: nine lands, one missing fox |
| [Land of the day](https://games.teleionlabs.com/fox/#open=today) | A new land every day with two changed rules, the same for everybody |
| [Fox Trails](https://games.teleionlabs.com/trails/) | A runner with 400 trails in sixteen lands, one to three minutes each, with a new trail every day |
| [Fox Party](https://games.teleionlabs.com/fox/#open=party) | A board game with 36 small games. Alone or with friends online |
| [The shared grove](https://games.teleionlabs.com/fox/#open=grove) | Plant a tree. It grows in real days, and strangers can water it |
| `extras/` | Platformers, a rally, a flying game, a snowstorm and older foxes |

This is a beta. Some parts are still rough, and [docs/CONTINUITY.md](docs/CONTINUITY.md) and [docs/EXTRAS_REPORT.md](docs/EXTRAS_REPORT.md) say openly which.

## Start it yourself

    docker build -t teleion-games . && docker run -p 8080:8080 teleion-games

Then open http://localhost:8080 . Without Docker: Node 22.13 or newer, `npm ci && npm run build && DATA_FILE=games.sqlite npm start`.

## Everything is data

| Layer | File | What it does |
|---|---|---|
| Graph | `src/engine/graph.mjs` | Typed links with data. Relations can have parents, be two-way, allow one target, or forbid circles |
| Ontology | `src/engine/ontology.mjs` | Kinds with several parents. A fixed order (C3) decides who wins, and every value knows where it came from |
| Simulation | `src/engine/sim.mjs` | 60 steps a second, seeded, no drawing. The same seed gives the same world everywhere |
| Drawing | `src/view.mjs`, `src/styles.mjs` | Shapes from parts, nine art styles |
| Content | `src/packs/*.json` | Kinds, lands, tasks, the story. Made by `tools/make_packs.py` |
| Rules online | `core/` | Rooms, party, grove. Knows no cloud |
| Hosts | `adapters/` | Cloudflare, or a plain container on any server |

A pack is one JSON file. `src/packs/giants.json` is the shortest: it makes every other animal grow. A **realm** is a place. A **dimension** is a set of laws for a place. All nine dimensions work in every land.

## The workshop
`works/` holds five engines that make levels, prove them and repair them, and that look for faults. A small model, a person or nobody at all can drive them. Start with [works/README.md](works/README.md).

Above them sits the boss, who looks at all workshops and spends the next minutes where they help most. `node works/works.mjs boss --minutes=5`

The idea factory writes [ideas for small games](docs/IDEAS.md), and a compiler turns many of them into playable games without code: `node works/works.mjs game 16`. Twelve are in the game already.

## Guides
[AGENTS.md](AGENTS.md) lists nine short guides in `.claude/skills`: make trails, add an obstacle, a land or a small game, find faults, make films, write for players. A test checks that every file and command in them is real. In our first trial a small model followed them and wrote 100 letters for the runner, with none refused, and put 12 small games into the pack. A person rewrote the descriptions of those 12, because they promised things that were not there. No program had noticed.

Want to help? [CONTRIBUTING.md](CONTRIBUTING.md)

## Checks

`npm test` for the quick ones, `tools/audit/run.sh http://localhost:8080` for all auditors: bodies inside bodies, paws that slide, links, newcomers, every land to its end. See [docs/AUDITORS.md](docs/AUDITORS.md).

## Moving it to another host

[adapters/README.md](adapters/README.md) and [deploy/README.md](deploy/README.md).

## Rights

Copyright 2026 Teleion Labs. The code is here to read, run and learn from. There is no open source license yet, so please ask before you reuse it in your own project. Parts by others are listed in [NOTICE.md](NOTICE.md).
