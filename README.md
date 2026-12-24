# Teleion Games

![A small fox looks up at a tower with a lamp. Beams of light run over the woods](gallery/art/hero.jpg)

**Play now: [games.teleionlabs.com](https://games.teleionlabs.com)** Free, in your browser, no account. On a phone, open a game and choose "Add to home screen": [Lantern Rows](https://games.teleionlabs.com/rows/) and [Fox Trails](https://games.teleionlabs.com/trails/) then work without a network too.

A family of fox games on one small engine of our own. No game engine underneath, no build step for the game code: plain JavaScript modules and three.js.

| The story | The runner |
|:-:|:-:|
| ![Foxes at home, beams of light, a giant fox, a river](docs/media/story.webp) | ![A fox glides on warm air, slides under a roof and dodges hot springs](docs/media/trails.webp) |
| [Nine lands, one missing fox](https://games.teleionlabs.com/fox/) | [400 letters to carry](https://games.teleionlabs.com/trails/) |
| **The ride** | **The match game** |
| ![A fox on a motorcycle, a sidecar and a van, through autumn, crystal night and neon](docs/media/ride.webp) | ![Two animals play three in a row on one board](docs/media/rows.webp) |
| [A road without an end](https://games.teleionlabs.com/ride/) | [Duels and 150 winter baskets](https://games.teleionlabs.com/rows/) |

**44 small games**, each one five growing rounds long. Twelve of them were made by a compiler from an idea, without code.

![Forty four small games, one picture each](docs/media/small-games.jpg)

**Seventeen art styles**, switched while you play, in the story, the runner and the ride.

![One road and one trail in seventeen styles](docs/media/styles.jpg)

## All games

| Game | What it is |
|---|---|
| [Saving the Fox Realms](https://games.teleionlabs.com/fox/#open=kingdom) | Nine dark towers, one small light, mirrors on every hill |
| [The Lamp on the Mountain](https://games.teleionlabs.com/fox/) | The first story: nine lands, one missing fox |
| [Land of the day](https://games.teleionlabs.com/fox/#open=today) | A new land every day with two changed rules, the same for everybody |
| [Fox Trails](https://games.teleionlabs.com/trails/) | A runner with 400 trails in sixteen lands, a new trail every day, and twenty long roads |
| [The Long Way Round](https://games.teleionlabs.com/ride/) | An endless world that builds itself. Bring the post by motorcycle, sidecar, van, sled or floating leaf |
| [The Loud Lobby](https://games.teleionlabs.com/lobby/) | Six animals plan an evening, all at once. Say what was agreed. Language models take [the same test](https://github.com/Amarel-Taylor-Scott/awesome-ai-game-dev-skills-and-frameworks/blob/main/skills/test-with-a-lobby/SKILL.md) |
| [Lantern Rows](https://games.teleionlabs.com/rows/) | Three in a row. Duel an animal or a friend on one board, or fill 150 baskets |
| [Fox Party](https://games.teleionlabs.com/fox/#open=party) | A board game with 36 small games. Alone or with friends online |
| [The shared grove](https://games.teleionlabs.com/fox/#open=grove) | Plant a tree. It grows in real days, and strangers can water it |
| `extras/` | Platformers, a rally, a flying game, a snowstorm and older foxes |

This is a beta. Some parts are still rough, and [docs/CONTINUITY.md](docs/CONTINUITY.md) and [docs/EXTRAS_REPORT.md](docs/EXTRAS_REPORT.md) say openly which.

## Start it yourself

    docker build -t teleion-games . && docker run -p 8080:8080 teleion-games

Then open http://localhost:8080 . Without Docker: Node 22.13 or newer, `npm ci && npm run build && DATA_FILE=games.sqlite npm start`.

## Everything is data

```mermaid
flowchart LR
  P["Packs<br/>lands, animals, tasks as JSON"] --> O["Ontology<br/>kinds with several parents"]
  O --> G["Graph<br/>who loves, visits, fears whom"]
  G --> S["Simulation<br/>60 steps a second, seeded, never draws"]
  S --> V["Picture<br/>shapes from parts, seventeen styles"]
  S --> T["Test players<br/>finish every land and level"]
  S --> R["Rooms online<br/>same rules on the server"]
  V --> Y((You))
  T --> A["Auditors<br/>who also look at the picture"]
```


| Layer | File | What it does |
|---|---|---|
| Graph | `src/engine/graph.mjs` | Typed links with data. Relations can have parents, be two-way, allow one target, or forbid circles |
| Ontology | `src/engine/ontology.mjs` | Kinds with several parents. A fixed order (C3) decides who wins, and every value knows where it came from |
| Simulation | `src/engine/sim.mjs` | 60 steps a second, seeded, no drawing. The same seed gives the same world everywhere |
| Drawing | `src/view.mjs`, `src/styles.mjs` | Shapes from parts, seventeen art styles |
| Content | `src/packs/*.json` | Kinds, lands, tasks, the story. Made by `tools/make_packs.py` |
| Rules online | `core/` | Rooms, party, grove. Knows no cloud |
| Hosts | `adapters/` | Cloudflare, or a plain container on any server |

A pack is one JSON file. `src/packs/giants.json` is the shortest: it makes every other animal grow. A **realm** is a place. A **dimension** is a set of laws for a place. All nine dimensions work in every land.

## The workshop
`works/` makes levels, small games, ideas and shot lists, proves them and repairs them. A small model, a person or nobody at all can drive it. Start with [works/README.md](works/README.md).

```mermaid
flowchart TD
  B["Boss<br/>where do the next minutes help most?"] --> K["Keeper<br/>which engine gets this order?"]
  K --> E1["Pathfinder<br/>goal first"] & E2["Grower<br/>a seed and rules"] & E3["Mosaic<br/>what usually follows what"] & E4["Swarm<br/>many scouts, best of every kind"]
  E1 & E2 & E3 & E4 --> F["Build"]
  F --> T["Try<br/>a careful, a normal and a clumsy player"]
  T --> J{"Judge<br/>sure 0 to 100, and faults that never pass"}
  J -- "not yet" --> X["Repair<br/>what helped with this fault before"] --> T
  J -- "good" --> D["Desk<br/>one small question about words"] --> H["Shelf"] --> L["The game"]
  J -. "nine repairs, still no" .-> K
  H -. "did the shelf grow?" .-> B
```

| Workshop | Has made |
|---|---|
| `trails` | 400 trails, every one finished by a test player without a fall |
| `rows` | 150 boards, every one winnable, tried with different luck |
| `ideas` | [120 ideas for small games](docs/IDEAS.md), 42 of them playable at once: `node works/works.mjs game 16` |
| `hunts` | 100 strange visits, to find what breaks |
| `films` | shot lists for short clips |

## Guides
[AGENTS.md](AGENTS.md) lists ten short guides in `.claude/skills`: make trails and match levels, add an obstacle, a land or a small game, find faults, make films, write for players. A test checks that every file and command in them is real. In our first trial a small model followed them and wrote 100 letters for the runner, with none refused, and put 12 small games into the pack. A person rewrote the descriptions of those 12, because they promised things that were not there. No program had noticed.

Want to build your own small world? The skills and frameworks behind these games, with a starter: [awesome-ai-game-dev-skills-and-frameworks](https://github.com/Amarel-Taylor-Scott/awesome-ai-game-dev-skills-and-frameworks)

Want to help? [CONTRIBUTING.md](CONTRIBUTING.md)

## Checks

`npm test` for the quick ones, `tools/audit/run.sh http://localhost:8080` for all auditors: bodies inside bodies, paws that slide, links, newcomers, every land to its end. See [docs/AUDITORS.md](docs/AUDITORS.md).

## Moving it to another host

[adapters/README.md](adapters/README.md) and [deploy/README.md](deploy/README.md).

## Rights

Copyright 2026 Teleion Labs. The code is here to read, run and learn from. The parts made for reuse are free under the MIT license in [awesome-ai-game-dev-skills-and-frameworks](https://github.com/Amarel-Taylor-Scott/awesome-ai-game-dev-skills-and-frameworks): the level engines, the match game rules, the runner rules and more. For everything else in this repository, please ask first. The fox characters, the stories and the art stay ours. Parts by others are listed in [NOTICE.md](NOTICE.md).
