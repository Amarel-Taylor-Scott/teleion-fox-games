# One core, many hosts

| Folder | What it is | Knows a cloud? |
|---|---|---|
| `core/` | Rules of rooms, party, grove; addresses (`routes.mjs`, `address.mjs`) | no |
| `src/`, `extras/`, `gallery/` | The games and the front page. Built into `dist/`, plain files | no |
| `adapters/cloudflare/` | Durable Objects, rate limiter, asset store. With `wrangler.jsonc` | Cloudflare |
| `adapters/container/` | Node server, SQLite file, WebSockets. With `Dockerfile` | none, runs anywhere |
| `deploy/` | How to start it: any server, AWS | per folder |
| `site.json` | The only place with our own addresses | |

A test (`tests/container.test.mjs`) fails if cloud code gets into `core/` or `src/`.

## A new host needs only this
`handle(request, platform)` in `core/routes.mjs` answers everything. The platform gives:
- `room(code)`: `create`, `info`, `join`. Use `Room` from `core/room.mjs` with a small store: `get put del list wipe alarm lines`.
- `grove()`: `look`, `move`. `allow(kind, who)`: the limits. `who(request)`. `assets.fetch(request)`: files of `dist/`.

Then run the same tests against it: `BASE=http://... node --test --test-force-exit tests/live.test.mjs`.

## Limits to know
- The container keeps all rooms in **one process**. That is simple and enough for a start. For more than one server, send each room code to the same server, or write a store and line adapter on a shared service.
- Rooms live for minutes. Only the grove must be carried over.
