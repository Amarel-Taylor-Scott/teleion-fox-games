#!/bin/sh
# All auditors in a row, gently. tools/audit/run.sh [URL of a running site]   Prints one line each; details in /tmp/audit
cd "$(dirname "$0")/../.."; U=${1:-http://127.0.0.1:8080}; O=/tmp/audit; mkdir -p $O; bad=0
do_(){ n=$1; shift; if timeout 900 "$@" >$O/$n.txt 2>&1; then echo "ok   $n"; else echo "LOOK $n   $O/$n.txt"; bad=1; fi; }
do_ rules      node --test tests/packs.test.mjs tests/rules.test.mjs tests/versions.test.mjs
do_ story      node --test tests/continuity.test.mjs tests/kingdom.test.mjs
do_ bodies     node --test tests/bodies.test.mjs tests/clip.test.mjs
do_ movement   node --test tests/life.test.mjs tests/gait.test.mjs tests/feet.test.mjs tests/moves.test.mjs
do_ whole_game node --test tests/all.test.mjs tests/evolving.test.mjs
do_ trails     node --test tests/trails.test.mjs
do_ workshop   node --test tests/works.test.mjs
do_ hosting    node --test tests/container.test.mjs tests/address.test.mjs tests/gallery.test.mjs
do_ links      python3 tools/audit/links.py "$U/"
do_ start      python3 tests/front_look.py "$U/fox" $O/front look
do_ newcomers  python3 tests/newcomer.py "$U/fox" $O/new
do_ lesson     python3 tests/lesson_look.py "$U/fox"
do_ front_page python3 tests/gallery_look.py "$U/"
do_ side_games python3 tests/extras_look.py "$U"
do_ rooms      node tests/room_look.mjs "$U"
exit $bad
