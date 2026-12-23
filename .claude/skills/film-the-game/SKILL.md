---
name: film-the-game
description: Make short films or pictures from the games, picture by picture, and check them before anybody sees them. Use for clips, trailers, previews and screenshots.
---

# Film the game

1. Build the page the films are taken from: `npm run build`
2. A film of Fox Trails plans itself: `node works/works.mjs one films 7`, then `node works/works.mjs ship films`. The plan is in `works/shelf/films`.
3. Look first, cheap: `python3 tools/film/trails.py works/shelf/films/plan-007.txt /tmp/a.mp4 look`
4. Then film: the same with `film` at the end.
5. A film of the big game: write a plan like the ones `tools/film/plans.py` makes, then `tools/film/shoot.py` (pictures) and `tools/film/cut.py` (words, voice, music).
6. Check: `python3 tools/audit/film.py /tmp/a.mp4`. Black parts, frozen parts, silence, loudness, flashes.
7. More than 3 flashes in one second can harm people. Look at that second. A real fault is filmed again. A fast pan is softened: `python3 tools/film/calm.py fix IN.mp4 OUT.mp4`

Order matters: soften the shots, then put the words on. White words turn grey otherwise.
Watch the whole film once. Nothing is posted by a program.
