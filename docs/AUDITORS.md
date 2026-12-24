# Auditors
Each one asks one question a player would ask, measures it, and fails loudly. `tools/audit/run.sh URL` runs them all.

| Auditor | Question | Where |
|---|---|---|
| Bodies | Does anybody stand inside somebody else? | `tools/audit/bodies.mjs` |
| Clipping | Is anybody inside a wall, under the ground or under water? | `tools/clip.mjs` |
| Movement | Do paws slide? Do turns look natural? | `tests/feet`, `tests/gait` |
| Life | Does every character have something to do? | `tests/life` |
| Whole game | Can every land and small game be finished? | `tests/all` |
| Fox Trails | Can each of the 400 levels be finished? Is water wet? Do dangers really stop somebody? | `tests/trails` |
| Ground sounds | Can a program tell snow from wood? Do the paws really play the ground they run on? | `tests/sound`, `tests/steps_look.py` |
| Thumbs | Can the fox be played on a phone, upright and lying, by real touches? Does a button lie on another? | `tests/thumbs_look.py` |
| The Long Way Round | Is a world the same for everybody? Does every road lead somewhere? Can every vehicle bring its letters? Do all styles draw? | `tests/ride`, `tests/ride_look.py` |
| The Loud Lobby | Is every question fair, with one right answer and a line that proves it? | `tests/lobby`, `tests/lobby_look.py`, `tests/same_look.py` |
| Lantern Rows | Is a board always whole? Can each of the 150 levels be won? Are the animals fair to each other? Does it work without a network? | `tests/rows`, `tests/rows_look.py` |
| Workshop | Do the judges say no when something is broken on purpose? | `tests/works` |
| Guides | Is every file and command in the ten guides real? | `tests/skills` |
| Fault hunt | What breaks when somebody plays in a way nobody planned? | `node works/works.mjs many hunts 0 100 --minutes=10`, faults in `works/found` |
| Small games | Can all five rounds of each be won, and do they last long enough? | `tests/rounds` (`PART=0/12` for a part) |
| Continuity | Are people where the story says? One name for one person? Are the numbers true? | `tests/continuity`, `docs/CONTINUITY.md` |
| Newcomer | Does every door begin with the lesson and lead to what was chosen? | `tests/newcomer.py` |
| Lesson | Can the first lesson be finished through the real pages? | `tests/lesson_look.py` |
| Start | One question at a time, at most four answers, nothing cut off? | `tests/front_look.py` |
| Front page | Do search, kinds and links work at four sizes? | `tests/gallery_look.py` |
| Side games | Start, end, lose, pause, sound, touch, way back? | `tests/extras_look.py` |
| Links | Does every address answer? | `tools/audit/links.py` |
| Hosting | The same rooms on every host? | `tests/live`, `tests/container` |
| Films | Black, frozen or silent parts? Too loud? More than 3 flashes in a second? | `tools/audit/film.py`; repair with `tools/film/calm.py` |
| Publishing | Is anything private in the public copy? | a script of our own, not in this repository |

## Proof is not a picture
The first 60 levels of Fox Trails were "proven" while brooks, bridges and ice were missing: a wrong number had put their end before their beginning, for the player and for the judge alike. The pictures showed it. So every auditor that plays needs one that looks, and a test that plants a fault.

## What no auditor can do yet
Hear whether the music is good, feel whether a jump is fun, or hold a real phone. People have to.

## For a reviewing agent
Give each agent one question, the way to run the matching auditor, and this rule: look at the pictures yourself, and never report something as working that you did not see. One agent finds, another one checks the finding, a third one fixes.
