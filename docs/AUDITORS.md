# Auditors
Each one asks one question a player would ask, measures it, and fails loudly. `tools/audit/run.sh URL` runs them all.

| Auditor | Question | Where |
|---|---|---|
| Bodies | Does anybody stand inside somebody else? | `tools/audit/bodies.mjs` |
| Clipping | Is anybody inside a wall, under the ground or under water? | `tools/clip.mjs` |
| Movement | Do paws slide? Do turns look natural? | `tests/feet`, `tests/gait` |
| Life | Does every character have something to do? | `tests/life` |
| Whole game | Can every land and small game be finished? | `tests/all` |
| Continuity | Are people where the story says? One name for one person? Are the numbers true? | `tests/continuity`, `docs/CONTINUITY.md` |
| Newcomer | Does every door begin with the lesson and lead to what was chosen? | `tests/newcomer.py` |
| Lesson | Can the first lesson be finished through the real pages? | `tests/lesson_look.py` |
| Start | One question at a time, at most four answers, nothing cut off? | `tests/front_look.py` |
| Front page | Do search, kinds and links work at four sizes? | `tests/gallery_look.py` |
| Side games | Start, end, lose, pause, sound, touch, way back? | `tests/extras_look.py` |
| Links | Does every address answer? | `tools/audit/links.py` |
| Hosting | The same rooms on every host? | `tests/live`, `tests/container` |
| Films | Black, frozen or silent parts? Too loud? | `tools/audit/film.py` |
| Publishing | Is anything private in the public copy? | a script of our own, not in this repository |

## What no auditor can do yet
Hear whether the music is good, feel whether a jump is fun, or hold a real phone. People have to.

## For a reviewing agent
Give each agent one question, the way to run the matching auditor, and this rule: look at the pictures yourself, and never report something as working that you did not see. One agent finds, another one checks the finding, a third one fixes.
