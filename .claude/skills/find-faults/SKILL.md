---
name: find-faults
description: Look for what is broken in the games: strange visits, bodies inside bodies, places nobody can finish, pages that do not fit. Use before publishing, or when somebody says "something is wrong".
---

# Find faults

`docs/AUDITORS.md` lists every auditor and its one question. Take the one that fits.

1. Quick, no browser: `npm test`
2. Strange visits: `node works/works.mjs many hunts 101 110 --minutes=1`. Faults are written to `works/found`, with place, hero, seed and steps, so anybody can see them again.
3. Everything, about an hour: `tools/audit/run.sh http://localhost:8080`

When you report a fault, say: where, which seed, what a player sees, what should happen.
When you fix one: first write a test that fails, then fix, then look at a picture.

Rules that saved us
- Never call something working that you did not see.
- Player and judge can share one mistake. The first 60 trails were "proven" without any water in them.
- A test that fails only on a busy computer is a slow test. Run it alone before you change code.
