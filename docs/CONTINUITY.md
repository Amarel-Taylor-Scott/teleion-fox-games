# Continuity of the fox games

Checked on 2026-12-22, about 16:00 UTC, against the working copy (last commit 944d1d1, plus a new start screen, `src/front.mjs`, that was being written at that time). Line numbers in `src/app.mjs`, `src/ui.mjs` and `src/front.mjs` may move. Nothing but this file was changed.

How it was checked: all text of the packs was printed and read, the packs were loaded with the game's own engine to count and to follow links, and the code that shows each text was read. The older arcade (links that begin with `mega:` or `pages:`) lives elsewhere and was not checked. The finished films were not watched; only their scripts and shot lists were read.

`src/packs/basin.json` is written by `tools/make_packs.py`. Change the text there and run it, or the next run brings the old text back. **[V]** means the line is spoken: record it again, or it plays without a voice. A new name alone needs no new recording.

---

## 1. Canon

Facts from the main game. Lines marked **Decide** are my proposal, because the game does not say.

**Who**
- **Rowan** and **Lark** are two red foxes and a pair. They live in Fox Valley. The player picks one and goes looking for the other. In the side games Rowan is "he" and Lark is "she". The main game uses names only, and should keep doing so.
- **The missing fox** hums when scared, leaves lanterns, letters and bluebells ("follow me"), and is called the keeper of the lamp.
- **Pipkin** is their first kit, born in spring, at the end of the first story.
- **Old Crane** teaches the first steps in the little meadow and sends the hero off in Fox Valley.
- **Moss, Bee and Dew** are fox neighbors and parents. Fernlet is Moss's kit, Honey is Bee's, Star is Dew's. Nobody knows whose kit Bramble is. Pip and Ripple are lost in the Wildlands.
- **Helpers by land:** Hazel (rabbit) and Tansy (fox, a hundred years ago) in Fox Valley. Bram (beaver) and Tully (otter), Still River. Thorn (stag), Emberwood. Old Plop (frog), Firefly Marsh; he also teaches the party. Miko (red panda), Crystal Caverns. Fen (deer), Wildlands. Old Frost (snow hare), Frostspine. Kit (red panda), Sunbeam Canopy.
- **Skitter** (squirrel), **Tumble** (raccoon) and **Burdock** (young bear) can be played everywhere except in the first story. Juniper and Mallow only race.

**The lamp** stands at the High Shrine above the clouds, in Sunbeam Canopy. Herds and lost things find home by it. Nobody remembers who lit it first. It burns sun seeds. It went out in one night; the game never says how. It takes two to light it.
**Decide:** one fox can keep it burning, but lighting it takes two. That is the secret, not the reason it went out.

**The nine lands**
1. Fox Valley (autumn, home). The road splits here.
2. River road: Still River, then Emberwood, then the Wildlands.
3. Marsh road: Firefly Marsh, then Crystal Caverns.
4. Both roads reach Frostspine. One road is enough to open it.
5. Sunbeam Canopy, then Home Valley (the same valley in spring).

**The ending.** The missing fox is found in the ice of Frostspine: "You took your time." Together they light the lamp. The light runs home. In spring they make a den, and Pipkin arrives.

**Saving the Fox Realms.** Another country with its own lamp, the First Lamp, which never went out. Nine folk (foxes, rabbits, beavers, squirrels, raccoons, bears, deer, owls, snow hares) each have a tower. In one bad winter they turned their mirrors home, and the light stopped traveling. The player does each folk a favor and leads the light from mirror to mirror. The game does not say how this follows from the first story.
**Decide:** it comes after the first story and lies beyond the mountain. It is not Aurelia Basin, and its people are other people.

**Realm and dimension are two ideas**
- A **realm** is a place: a country with its own ground, sky and people. You walk there.
- A **dimension** is a set of laws for a place. You stay where you are, and the laws change. There are nine: Now, Then, Dream, Spirit, Moon, Tiny, Mirror, Frost, Wind. Every land has all nine.

**What the signs do**
- **Stone ring:** step in and play a small game in another place.
- **Pool of light:** hop in, and this same land follows other laws. Hop in again to go back. Dream has no pool: you fall asleep by a fire.
- **Old gate:** opens when a land is saved, and leads on.
- **Star ring:** five of nine signs are an address of another planet.

**The side games**
- *Two Winters*: Rowan's dream in the night Lark left. It ends where the first story begins. It fits.
- *Nine Realms*: after the first story; Rowan is a father. The lands match the map.
- *Four Seasons*: a bedtime story Lark tells Pipkin. Its places are not on the map, and need not be.
- *Rattlewood Rally*, the party and the small games are play, not story.
- *Fox Garden* and *Blizzard* are older games with no link to Rowan and Lark.

---

## 2. Words list

| Thing | Use | Do not use |
|---|---|---|
| One of the nine places of the first story | **land** | realm, world, place, dimension |
| One of the nine countries of the kingdom | **realm** | kingdom, land, dimension |
| All nine realms together | **the kingdom** | nine kingdoms |
| Now, Then, Dream, Spirit, Moon and so on | **dimension** | realm, world |
| What a dimension changes | **laws** | rules |
| What Land of the day, a version or the party changes | **rules** | laws |
| The way into a dimension | **pool of light** | gate, ring, portal, moon pool |
| The way into a small game | **stone ring** | portal, glowing ring, ring of runes |
| The way out of a saved land | **the old gate** | door, portal |
| The way to a planet | **star ring** | gate |
| A planet behind the star ring | **world** | land, realm |
| Danger marks on the ground | **yellow circle, red circle** | ring |
| The dimension of a hundred years ago | **Then** | moon pool, long ago |
| A short game | **small game** | minigame |
| A fox child | **kit** | cub (Fox Garden may keep it) |
| Things a neighbor asks for | **favor** | side task |
| The lamp of the first story | **the lamp on the mountain** | first lamp |
| The lamp of the kingdom | **the First Lamp** | the lamp |
| Who is lost | **one missing fox** | one missing friend |
| The teacher's place | **the little meadow** | first steps |

---

## 3. Findings

### A. Breaks the story

| # | Where | What it says, and what is wrong | Proposed |
|---|---|---|---|
| 1 | `src/packs/basin.json:1244` (`IceCage`), `src/engine/sim.mjs:57` | Text: "Behind it, very quietly, somebody is humming" and "{love} is free!" **But nobody is in the ice.** The engine puts the missing fox in the thing that has `Holds`, and no thing in any pack has it. Loaded with either hero, Frostspine has no missing fox before or after the ice melts. The film borrows one and then hides it. The fox first walks with you in the next land. | Data, not text: add `"Holds": {}` to `set` of `IceCage` in `tools/make_packs.py`. Tried in memory: no errors, Lark (or Rowan) stands in the ice and follows afterwards. Play the scene once after the change. |
| 2 | `basin.json:13810` | "The lamp cannot be lit by one fox. That is why it went out." A lamp does not go out because it is hard to light. Lark also kept it alone, and never reached it that night: "I can see the lamp. The ice is closing behind me." | "One fox can keep the lamp burning. To light it again takes two. This time there are two of you." **[V]** |
| 3 | `basin.json:20413` and the red panda in Crystal Caverns | Two red pandas called Miko, with the same voice. One "came down here to take one picture". The other is "Miko, the keeper" and "the last keeper of the First Lamp". | Name the keeper **Sorrel**. Name: "Sorrel, the keeper". Tasks (20678, 21375): "Talk to Sorrel at the First Lamp", "Go back to Sorrel at the First Lamp" |
| 4 | `basin.json:15849` and `20690` | Two foxes called Tansy, with the same voice and color. One "lived here a hundred years ago". The other stands in the kingdom today. | Name the kingdom fox **Marigold**. Task (20713): "Talk to Marigold" |
| 5 | `gallery/games.json:401`, `basin.json:21409`, `20412`, `tools/clip_ship.py:5` | "Nine kingdoms have gone dark" and "one lamp lit nine kingdoms", against "across the whole kingdom" and "The kingdom is bright". The front page also promises to "bring everybody home". Nobody is lost in this story. | Front page: "Nine realms have gone dark. You are small, and you have one light to lead. Turn the mirrors, wake the towers, and let nine folk see each other again." Clip: "Nine dark realms, and one small light. Every mirror looks the wrong way. Turn them back." |
| 6 | `basin.json:21409` | Nothing says how the kingdom follows the first story. The front page puts it first, so a new player meets it with no ground under it. | "Beyond the mountain there is a kingdom of nine realms. Once, one lamp lit them all. Its light went from hill to hill, from mirror to mirror, and nobody was ever quite alone. Then came a bad winter, and one folk after another turned its mirror home." **[V]** |
| 7 | `basin.json:1308`, `17919` | Pick Lark, and the menu says "Keeps the lamp, and hums." The film then says "Rowan was its keeper, and hummed while working." Two keepers, and neither text knows of the other. | Film: "Two foxes took turns to keep it. {love} always hummed while working." **[V, both names]** Menu line for Lark: "Hums in the dark, and keeps going." |

### B. Confusing

| # | Where | What it says, and what is wrong | Proposed |
|---|---|---|---|
| 8 | `basin.json:10336`, `11604` | "Through the moon pool: find three bridge pegs" and "Through the moon pool: plant three acorns". The pegs and seedbeds are in **Then**. Moon is another dimension with a pool of its own. The sign over the right pool says "A hundred years ago". | "Hop into the pool called Then: find three bridge pegs" and "Hop into the pool called Then: plant three acorns" |
| 9 | `src/signs.mjs:14` | The sign says "A hundred years ago"; the list, the shards and the messages say "Then". | Sign: "Then, a hundred years ago" |
| 10 | `tools/film/lines.json:81` (trailer) | "Some rings of light change the world." The game teaches the opposite: "Rings take you somewhere else. A pool is another kind." (`basin.json:18553`) | "Some pools of light change the laws. Here, you weigh almost nothing." Record and cut again. |
| 11 | `src/app.mjs:246` | "Step through its gate to find it." and "Gates open into them." There are no gates to dimensions, and Dream has no pool. | "Hop into its pool of light to find it." and "Pools of light lead into them. For Dream, fall asleep by a fire. The skill Compass lets you step across anywhere." |
| 12 | `src/ui.mjs:147` | Map key: "Gates and doors". It shows the old gate, pools and star rings. | "Gate, pools and star ring" |
| 13 | `basin.json:16583` and the other `Gate...` kinds | "Step through into Moon." Shown in Look inside. | "A pool of light. Hop in, and the laws of Moon hold here." The same for the others. |
| 14 | `basin.json:18563` | Last words of the lesson: "Out there the lamp has gone out, and somebody has to go. Perhaps a fox." The lesson also comes before the kingdom, the grove, today's land and the open world, where this is not true. Before the first story it tells the news too early. | "That is all I know. The old gate is open. Go on. Somebody out there will be glad of a fox." **[V]** |
| 15 | `gallery/games.json:53` | Fox Party: "more than thirty small games". There are 32 in all, but the party leaves out eight (`core/rooms.json`, `skip`). It plays 24. | "Four big boards, ten items, duels, and 24 small games. Alone, or online with a room code." |
| 16 | `basin.json:5198` and `21141` | Two deer, "Fen" and "Fen the Tall", with the same voice. | Kingdom deer: **Aspen the Tall**. Task (21163): "Talk to Aspen the Tall" |
| 17 | `basin.json:5229` and `21301` | Two old snow hares, "Old Frost" and "Mother Frost". Frost is also a dimension. | Kingdom hare: **Mother Drift**. Task (21323): "Talk to Mother Drift" |
| 18 | `basin.json:5263`, `13795` | A red panda is called "Kit". Everywhere else a kit is a fox child, and there is a key "Call a kit". | Name: **Bao**. Task: "Share three berries with Bao" |
| 19 | `basin.json:20412`, `21300` | The keeper says "every folk turned its mirror home". The hare says "nobody even took our mirror. They forgot us." | Keeper: "Then came one bad winter, and one folk after another turned its mirror home, to keep a little more light for itself." **[V]** |
| 20 | `basin.json:20156` | Towers: "It has not burned for a hundred years." But "We turned it to our own door, years ago" and "My mother turned it". That is one lifetime. | "It has not burned since the bad winter." |
| 21 | `basin.json:21124` | "So. It is spring. It has been spring for years." The kingdom is drawn in autumn colors. | "So. The winter is over. It has been over for years." **[V]** |
| 22 | `extras/two-winters/src/story.js:20` | "When the first lamp went out" (a hundred years ago). In the kingdom the First Lamp "never went out". | "When the old lamp on the mountain went out, every sound made me sad." and "Who lit it, long ago?" asked Rowan. |
| 23 | `extras/nine-realms/game/words.js:22` | "It burns nine lights. One from every realm. They have to be fetched again." In the first story the lamp burns sun seeds, and nobody ever fetched nine lights. | "Sun seeds are not enough for a night like this," said Rowan. "It needs nine lights, one from every land. I will fetch them." |
| 24 | `gallery/games.json:81`, `src/app.mjs:118` | Two Winters: "Jump between now and long ago". The game says: "One was still to come. One was a hundred years old." Neither is now. | "Rowan dreams of one valley in two winters, a hundred years apart. A 2D platformer." In the game's list: "One dream, two winters, a hundred years apart" |
| 25 | `basin.json:13811` | "over the new green forest". The marsh road alone opens Frostspine, so Emberwood may still be on fire. | "The light runs down the mountain, over the ice, over the rain, over the forest, all the way home." **[V]** |
| 26 | Home Valley in `tools/make_packs.py:312`, `src/app.mjs:63` | All six kits play at Home Valley, even when none was rescued. The last card then counts only the rescued ones: "0 kits safe at home". | Best: show only rescued kits. If that waits, change the card: "You brought {n} of 6 kits home yourself." |
| 27 | `basin.json:10383` | "Two paths lead on". The missing fox left letters on both roads, and no text explains it. | "The gate is open. Two paths lead on: the dry river, and the dark marsh. The scent of {love} is on both." **[V, both names]** |
| 28 | `src/app.mjs:116` | "A new story. Your stars stay". Only stars from small games stay. Stars from favors, secrets, shards and star worlds are lost. | "A new story. Stars from small games stay" |
| 29 | `src/app.mjs:63` | Last card: button "Play as Lark". It starts a new story and drops every star, with no warning. | "New story as Lark", with a second card: "Everything you found and learned will be gone." |
| 30 | `src/app.mjs:117` | "Eleven other ways for the world to be". There are eleven with the original, so ten others. | "Ten other ways for the world to be" |
| 31 | `extras/blizzard/index.html:6, 38, 60, 61` | The card says "Blizzard". The page says "FOXGLADE // ARCTIC SURVIVAL 3D", "AI DEMO (PRESS ANY KEY TO PLAY)" and "GEOTHERMAL VENTS". It reads like a test page. | Title "Blizzard". Under it: "One fox, one long storm." Tag: "The fox plays by itself. Press any key to take over." Bottom: "Hunt under the snow. Warm up at the hot springs." |
| 32 | `extras/garden/index.html:451, 455`, `gallery/games.json:113` | The card says "Fox Garden". The start page in the file says "Valley Frontier" and "Estuary", with a button "Watch agent". An older menu text in `src/app.mjs` (`SHEETS.more`, no longer opened from anywhere) promises "four fox families". | Heading "Fox Garden", button "Watch the fox play". One text for all lists: "Raise cubs by the water and help the village." |

### C. Small

| # | Where | What it says, and what is wrong | Proposed |
|---|---|---|---|
| 33 | `gallery/games.json:32`, `tools/gallery.mjs:33`, `src/app.mjs:240` | Land of the day: "two changed laws", "two changed rules", "Today's rules". Laws belong to dimensions. | "A new land every day, with two changed rules. The same one for everybody." |
| 34 | `gallery/games.json:408`, `tools/film/ship.py:4` | "one missing friend", but "one missing fox" in the game and on the card. They are a pair. | "The story. Nine lands, one missing fox." |
| 35 | `gallery/games.json:25`, `src/index.html:2, 3` | "bring Lark home" and "find Lark". The missing fox is Rowan if you pick Lark. | "Relight the lamp and bring the missing fox home." and "A fox adventure across nine lands. Save a forest, free a river, find the one you love, go home." |
| 36 | `basin.json:14170` | On the map of all lands: "The same valley, half a year later. It has two parents: spring, and Fox Valley." The second half is engine talk. | "The same valley, in spring." |
| 37 | `tools/film/lines.json:71` | Trailer: "So carry the kits. Free the river. Be kind to a bear." Kits follow; nobody carries them. The only bear in the nine lands sleeps: "Zzz. Best not." | "So bring the kits home. Free the river. Let the bear sleep." |
| 38 | `tools/film/lines.json:131` | Trailer: "You are late." Game: "You took your time." It works as a joke with "very, very late", but it is the best known line of the story. | "You took your time." |
| 39 | `tools/film/lines.json:240, 255` | "You can plant one tree." The game gives three acorns a day. "Right now that land is empty" stops being true with the first tree. | "You can plant a tree." and "That land began empty. Honestly, it looked a little sad." |
| 40 | `tools/film/lines.json:153` | Review: "One portal was standing in the middle of the road." | "One pool of light was lying in the middle of the road." |
| 41 | `tools/film/lines.json:225` | Names another maker's game. This is a film script, not game text, so the rule may not apply. | If it should apply: "But in one game, a stranger leaves a ladder." |
| 42 | `tools/clip_ship.py:6` | "Stand on the ring, wait, jump." The game says ripple and pounce. | "Stand on the ripple, wait, pounce." |
| 43 | `extras/first/index.html:2` | The first telling has the same page title as the main game. | "The first telling: The Lamp on the Mountain" |
| 44 | `extras/cloudbreak/index.html:7` | Page title "Cloudbreak: Four Skies"; the card says "Cloudbreak". | Card: "Cloudbreak: Four Skies" |
| 45 | `basin.json:18547` | "Step into the ring of runes", but the tasks say "Win a game behind a stone ring". | "Step into the stone ring" |
| 46 | `src/app.mjs:155` | "Lightning warns you with a yellow ring." and "When the red ring shows, run." Rings are ways into games. | "Lightning warns you with a yellow circle. Step out of it." and "When the red circle shows, run." |
| 47 | `basin.json:1322` | "The first cub of Lark and Rowan." | "The first kit of Lark and Rowan." |
| 48 | Skills, party, star ring, star cores, fallen stars, and the kit Star | One word for six things. Party stars and skill stars are the likeliest to be mixed up. | Keep "star" for skills. In the party, first mention: "great star" (the kind is already named so). |
| 49 | `src/app.mjs:118` | "Everything" lists Two Winters under "Older foxes" but not Four Seasons or Nine Realms, the two that follow the story. | Add both under a heading "More fox stories". |
| 50 | `README.md:32` | "24 small games", "two looks". Now 32 small games and nine looks. Not seen by players. | "32 small games, nine looks" |

### Checked, and right

32 small games in all. Nine looks. Eleven versions, counting the original. Four boards, ten items, up to eight players. Nine folk and nine towers. Nine dimensions, one shard of each in every land. 15,120 addresses. Rally: eight roads. Cloudbreak: three aircraft, twelve missions, four regions. Foxfire: seven kinds of road. The names and signs of the kits agree between the main game and Two Winters. Every line with the name of the missing fox is recorded for both.

---

## 4. Order of the stories for a new player

1. **The little meadow.** Three minutes with Old Crane.
2. **The Lamp on the Mountain.** The first story. Who is who, and what the lamp is.
3. **Two Winters.** Rowan's dream on the night before. It also works first, because it ends with "So in the morning, Rowan got up." Best after, when the player knows what the bluebell means.
4. **Nine Realms.** Pipkin's first dark night. The same lands, from the side.
5. **Four Seasons.** Lark tells Pipkin a story. Needs nothing but the family.
6. **Saving the Fox Realms.** The big journey beyond the mountain.

Land of the day, the shared grove, the party, the rally and the open world fit anywhere.

The front page opens with number 6 and calls number 2 "Start with the first story". That can stay if the kingdom's opening says where it lies (finding 6). Proposed text for the second button: "New here? Start with the first story".
