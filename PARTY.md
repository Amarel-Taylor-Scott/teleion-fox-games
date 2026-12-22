# The party

| File | What it holds |
|---|---|
| `tools/make_boards.py` | The four boards. One letter per space. Writes `core/boards.json` (rules) and `src/packs/party.json` (looks). |
| `core/rooms.json` | All numbers and words: spaces, items, luck, last rounds, bonus stars, prizes, time limits, computer foxes. |
| `core/party.mjs` | Turns, spaces, items, small games. Each board's special thing is one small object in `SPECIAL`. |
| `core/bots.mjs` | What a computer fox decides. Three levels. |
| `core/rules.mjs` | Checks every move, joins, leaves, time limits. `apply` for a move, `tick` for what happens by itself. |
| `src/party.mjs`, `party.css`, `party-icons.mjs` | The screen. Event by event, then the question the player must answer. |
| `src/together.mjs` | `HomeNet` (the same rules without a server) and shared lands. |

## Phases and moves

| Phase | Who acts | Moves | Time online |
|---|---|---|---|
| lobby, over | host | `set {board, rounds}`, `bots {n, level}`, `start` | none |
| intro, ready, results | every person | `ready` | 16, 45, 12 s |
| twist | the fox at the back | `twist {id}` | 12 s |
| roll | whose turn it is | `use {item, on}` once, then `roll` | 15 s |
| way | same | `way {to}` | 10 s |
| shop | same | `buy {item}` or `pass` | 12 s |
| rival, duel | same, then both | `rival {on}`, `sign {sign}` | 10, 9 s |
| play | everybody in the game | `score {score}` | length of the game, at most 75 s |

`on` is a seat, or the number of steps for Careful paws, or -1. When time runs out a computer fox decides that one move. At home there is no time limit outside the small games.

## Events, in the order they are shown

`start`, `round`, `board`, `help`, `twist`, `use`, `swap`, `dice`, `walk {path}`, `crack`, `sail`, `coins {i, n, total, why}`, `star`, `starmove`, `item`, `land`, `stuck`, `warp`, `luck`, `bought`, `rival`, `duel`, `game`, `done`, `results {ranks, points}`, `over {bonus, standings}`, and `join`, `leave`, `away`, `back`, `host`, `mark`.

## Add a board

Write a new `Board(...)` in `tools/make_boards.py`, one string per path, and run it. It warns when spaces stand too close or too far apart. A new special thing needs one entry in `SPECIAL` in `core/party.mjs`. Then run `node tools/ids.mjs .`, `node --test tests/rules.test.mjs`, and `node tools/balance.mjs 200`.

## People

A person who leaves is replaced by a computer fox that keeps the coins and stars. Whoever joins later takes that fox over. If all people are away, the party stands still.
