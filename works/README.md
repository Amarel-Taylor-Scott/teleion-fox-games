# The workshop

Five engines that make game levels, look for faults and plan short films. Each one writes a **graph**: small nodes, joined by edges, with loops that have a limit. One runner runs every graph.
You do not need to be clever to use it, and you do not need a model at all. Where taste is needed, a node asks one small closed question, and a person or a small model may answer it.

## Do one thing
Run everything from the main folder of the project. `--dry` only tries: nothing is written, even when it says GOOD.
```
node works/works.mjs help
node works/works.mjs one trails 40 --engine=grower --dry     try one level and see its graph
node works/works.mjs many trails 1 25                        make all that are missing
node works/works.mjs next trails                             the next open question
node works/works.mjs answer trails.letter-040 "Tea is ready."
node works/works.mjs ship trails                             write the finished levels into the game
```

## The five engines
| Engine | How it thinks | Use it when |
|---|---|---|
| **Pathfinder** | Goal first. Finds what must be learned before, then searches the best way there | the order names things that must be in it |
| **Grower** | A seed grows by rules: show, train, breathe, mix, peak, rest | it should feel told |
| **Mosaic** | Counts what usually follows what, fills the clearest place first | you want more of what is already liked |
| **Swarm** | Many scouts, a map with the best of every kind, useful changes are used more | nobody knows yet what good looks like |
| **Keeper** | Sees what is missing, gives the job to the engine with the best record, tries another, asks when stuck | many things have to be made |

Above the Keeper stands the **boss**: `node works/works.mjs boss`. It looks at all workshops, gives the next minutes to the one where they help most, checks whether its shelf really grew, and rests a workshop that brings nothing twice.

`node works/works.mjs game 16` is a compiler: it turns idea 16 into a playable small game made of data, and a test player must win its five rounds twice.

## What a node is made of
`rule` always the same answer. `histogram` counts what worked. `heuristic` scores with a rule of thumb. `skill` asks one closed question. `graph` builds and runs another graph.

## How sure is it?
Every finished thing was really tried, several times, by players who differ: a careful one, a normal one, a clumsy one.
**yes or no**: some faults may never pass, such as a level nobody can finish. **level**, 0 to 100: how sure we are. It is careful, so few tries never give a high number. **strength**: how many tries stand behind it. Below the wished level the judge sends the thing back; the repair that helped with this fault before is tried first. After nine repairs, or five without progress, another engine gets the job.

## Five workshops
| Name | Makes | "Good" means |
|---|---|---|
| `trails` | the 400 levels of Fox Trails | it can be finished, takes the planned time, and is as hard as planned |
| `ideas` | ideas for small games, from parts that exist | every part is in the game, the place fits the play, and it is not like another one |
| `rows` | the 150 boards of Lantern Rows | a good player nearly always wins, a beginner comes close, and there are few moves left over |
| `hunts` | strange visits to every land | nothing broke. Faults are written to `works/found` |
| `films` | shot lists of Fox Trails | something happens in every shot, no stumble, no land or camera twice in a row |

## Add a step (for example a new obstacle)
1. Put a pattern into `PATTERNS` in `src/trails/rules.mjs`: `about`, `teaches`, `needs` (what must be known before), `ask` (0 easy to 1 hard) and `make`, which puts things on the trail and gives back the length.
   Words for `teaches` and `needs`: steer, jump, duck, bounce, glide, ice, wind, choose. A new word is fine if something teaches it.
2. Name it in `fresh` of a land in `src/trails/worlds.mjs`. The 25 trails of a land are shared out over its `fresh` list in that order, so a pattern at the end first comes late in the land. The last trail uses the last two. Every later land may use it as well.
3. `node --test --test-name-pattern="long things|dangerous" tests/trails.test.mjs`
4. Ask for a trail that may have it. `node works/works.mjs order trails 63` shows what trail 63 may use. Then `node works/works.mjs one trails 63 --dry`. All engines read the same list, so all of them know the new step.
5. The game itself changes only with `ship`, and that needs all 400 levels. To make a land again, move its files out of `works/shelf/trails` and run `many`.

## Add a workshop
Copy `domains/films.mjs`. It must give: `steps`, `order(n)`, `set`, `cost`, `curve`, `build`, `attempt`, `measure`, `rules` (must never pass), `weak` (should be better), `soft` (0 to 1), `cell` (its place on the swarm's map), `fixes` and `fix`, `words`, `examples`. Nothing in the engines has to change.

## Limits, honestly
The players are rules, not people. They tell whether a level is possible, how long it takes and where one stumbles. They cannot tell whether it is fun. Look at the pictures, and let somebody play.
