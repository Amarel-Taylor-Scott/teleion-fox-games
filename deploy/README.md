# Moving the games to another host

**Players lose nothing they can see:** stories, stars and buildings are kept in their own browsers *for the address games.teleionlabs.com*. So keep the address and move only what stands behind it.

1. **Check:** `npm ci && npm test && ADAPTER=container node --test --test-force-exit tests/live.test.mjs`
2. **Start the new home**
   - any server with Docker: `DOMAIN=games.teleionlabs.com docker compose -f deploy/any-server/compose.yaml up -d`
   - AWS: `IMAGE=$(deploy/aws/push.sh)`, then `deploy/aws/up.sh $IMAGE games.teleionlabs.com`
3. **Look at it** before anybody else does: `python3 tests/image_look.py http://ADDRESS`
4. **Carry the grove over:** `node deploy/grove.mjs save https://games.teleionlabs.com grove.json`, then `load` it into the new database while the container is stopped.
5. **Point the name** `games` at the new address (an A record, not proxied, so the certificate can be made). The domain's name service is at Cloudflare too. It can stay there, or move first.
6. **Leave the old host running** for a few days. Going back is one record.

## What still depends on Cloudflare
- 24 older arcade games on the front page live at `*.workers.dev` and `*.pages.dev`. They are named once, in `site.json`. They need their own move.
- The name service of teleionlabs.com.
- The address `teleion-world-foundry.ta-amps.workers.dev`, which old links use. It ends with the account.
