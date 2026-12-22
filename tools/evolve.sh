#!/bin/sh
# Starts the real server locally and checks the grove, the daily land and the front page in a browser.
cd "$(dirname "$0")/.."; WR=$(ls -t $HOME/.npm/_npx/*/node_modules/.bin/wrangler | head -1); rm -rf /tmp/grove-dev; NODE_OPTIONS=--dns-result-order=ipv4first WRANGLER_LOG_PATH=/tmp/wrangler-logs "$WR" dev --persist-to /tmp/grove-dev --ip 127.0.0.1 --port 8795 --show-interactive-dev-session=false >qa/dev.txt 2>&1 & S=$!
for i in $(seq 40); do curl -s -m 2 -o /dev/null http://127.0.0.1:8795/api/grove && break; sleep 1; done
for t in grove day front; do echo "== $t"; timeout 240 python3 tools/evolve.py http://127.0.0.1:8795/ $t 2>&1 | grep -v "^  File\|\^\^" | tail -7 | cut -c1-300; done; kill $S; pkill -P $S 2>/dev/null; echo FINISHED
