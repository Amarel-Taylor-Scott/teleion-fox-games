# The nine small games, tested from start to end

Checked on 2026-12-22 on the files in `extras/`, in a real browser with the graphics card, at 1280x720 (keys and mouse), 390x780 (touch) and, for a look, 780x390 (phone held sideways). Pictures of every step were looked at.

Run it again: `python3 tests/extras_look.py URL [game ...]`. It presses the real Play button, reaches the ending, and fails on page errors, on requests to other sites, and on buttons that hang over the edge. `PICS=folder` keeps the pictures.

## Table

yes = worked already and was seen. fixed = did not work or was missing, works now and was seen.

| Game | Start | Goal clear | Ending reached | Lose and retry | Pause | Sound | Way back | Touch | Saved progress |
|---|---|---|---|---|---|---|---|---|---|
| Two Winters | yes | yes | yes, 16 rooms and the owl | yes, back to the last nest | yes | yes | fixed | yes | yes |
| Four Seasons | yes | yes | yes, 24 rooms | yes, back to the last nest | yes | yes | fixed | yes | yes |
| Nine Realms | yes | yes | yes, 37 rooms | yes, back to the last nest | yes | yes | fixed | yes | yes |
| Fox Garden | fixed | fixed | fixed (there was no last page) | no way to lose; a wrong scent lets you try again; Start again is new | yes | yes | fixed | yes | yes |
| Blizzard | fixed | fixed | fixed (there was none) | fixed (there was none) | fixed | fixed | fixed | fixed | fixed |
| The first telling | yes | yes | yes, 5 chapters | yes, too cold: wake at the first fire | fixed | yes, starts silent | fixed | yes | fixed |
| Foxfire | yes | yes | yes. The road has no end; a run ends when the hearts are gone | yes | yes | yes | fixed | yes | yes |
| Cloudbreak | yes | yes | fixed: 12 missions flown, last page is new | yes | yes | yes | fixed | yes | yes |
| Rattlewood Rally | yes | yes | yes, a whole cup of 4 races | a lost race can be run again; losing was not played | yes | yes | fixed | yes | yes |

## How the endings were reached

- **Platform games.** Recorded keys were played through the game's own rules inside the page, room by room, without drawing every step. The keys are in `tests/extras_tapes.py`. Those for Two Winters are new, made by a search and, for the owl, by a small scripted player.
- **The first telling, Foxfire, Cloudbreak, Rally.** The player built into each game. Also run without a picture: all 8 roads finish.
- **Fox Garden.** The real buttons, all 24 steps, with "Reduce motion" on so that walking is skipped.
- **Blizzard.** The fox's own player wins; standing still loses after about 50 seconds.
- Starting, first steps, pause and sound switch were done with real keys, clicks and touches.
- **No person has played any of these to the end.** Whether they are fun, and whether the difficulty is right, is not shown by this test.

## Fixed

**All nine**
- Every start page and every pause has "All games", a link to `/`. Foxfire, Cloudbreak and Rally had no way back at all.
- The first button says "Play". In Cloudbreak and Rally it now stands right under the title.

**Blizzard** (rebuilt; the old modes are kept)
- Before: no start page, no goal, no ending, no way to lose, no pause, no sound switch, no touch, and the top bar was cut off on a phone.
- Now: stay warm until morning, three minutes. Voles and hot springs give warmth, a spring runs cool and fills again. Win page, lose page, try again.
- "Endless", "Calm" (you never freeze, as before) and "Watch" (the fox plays by itself) are choices on the start page. "Fox: first" brings back the first fox.
- Steering follows the camera. Before, the keys kept pointing the same way while the camera turned.
- The fox no longer runs through pines. Its paws hold the ground (slide 1 to 3 percent of its speed).
- Touch stick, Run and Pounce. Sound, best score and choices are kept.
- Words from `docs/CONTINUITY.md` are used.

**Fox Garden**
- A first page with the goal and Play, a last page when the village is finished, and Start again in the pause.
- "Valley Frontier", "Estuary" and "Watch agent" are gone from the pages. The "All fox games" sign no longer lies over the text on a phone.

**The first telling**
- Pause (button, P or Esc), "Go on" with the chapter you reached, sound in the pause.
- The foxes' paws slid 25 to 60 percent of their speed at walking and running pace. They have the newer legs now, 1 to 3 percent. Fox Garden had the same old legs and got the same change.
- On a phone the buttons covered the story line and the place where the thumb steers. They moved up.

**Two Winters, Four Seasons, Nine Realms**
- "Buttons" is now "Settings", with the switches first.
- On an upright phone the buttons covered the fox. They stand under the picture, with the line "Turn your phone sideways for a bigger picture."
- The pause mark is easier to see. The sound line no longer lies over the fox.

**Cloudbreak**
- A last page when all twelve missions are flown. After the last mission the main button said "Try again" although you had won.

## Still open

1. `gallery/games.json` says Blizzard "Needs a keyboard." That is no longer true. It is outside `extras/`, so it was left alone.
2. On an upright phone the three platform games are small: the picture is 390x219. They work, and they say so. Sideways is better.
3. The voles in Blizzard may be too generous. The built-in player never gets cold. A person catches fewer, but nobody has tried.
4. In The first telling the camera can fall behind the fox on a very slow computer, so that the fox leaves the lower edge for a moment. Seen once, on this busy machine.
5. Sound was switched on and off, but nobody listened to it.
6. Clipping was judged from the pictures, not measured. Nothing was seen inside a wall, in the ground or under water. In Blizzard the fox still brushes the stones of a hot spring.
7. Not tried: gamepads, two players in Rally, time trial, Sunday drive, Easy and Calm in the page, the older parts of Fox Garden (Survive, Race, Coast), Safari and Firefox, a real phone.
8. `dist/` is older than these changes. It needs a build before anything is published.
