# For anybody who helps here, person or model

Fox games on one small engine. Plain JavaScript modules, content as data. Start with [README.md](README.md).

**You do not need to understand everything.** Pick the guide that fits. Each one is a page long, and `tests/skills.test.mjs` checks that every file and command in it exists.

| You want to | Guide |
|---|---|
| go on with whatever helps most | [run-the-workshop](.claude/skills/run-the-workshop/SKILL.md) |
| make or repair levels of the runner | [make-trails](.claude/skills/make-trails/SKILL.md) |
| make or repair levels of the match game | [make-match-levels](.claude/skills/make-match-levels/SKILL.md) |
| add an obstacle | [new-obstacle](.claude/skills/new-obstacle/SKILL.md) |
| add a land | [a-new-land](.claude/skills/a-new-land/SKILL.md) |
| turn an idea into a small game, without code | [new-small-game](.claude/skills/new-small-game/SKILL.md) |
| find out what is broken | [find-faults](.claude/skills/find-faults/SKILL.md) |
| make a clip or a picture | [film-the-game](.claude/skills/film-the-game/SKILL.md) |
| write any word a player reads | [write-for-players](.claude/skills/write-for-players/SKILL.md) |
| teach the engines something new | [new-workshop](.claude/skills/new-workshop/SKILL.md) |

## Always
- Nothing old is replaced. A new idea becomes one more choice.
- `src/engine` and `src/trails/rules.mjs` never draw and never use chance without a seed. The same seed gives the same run everywhere.
- Prove it, then look at it. Never say that something works if you did not see it.
- No secrets, no names of real people, no counting of players.
- Quick check before you hand over: `npm test`
