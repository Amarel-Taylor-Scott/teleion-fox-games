# Design lessons for the fox game

How to read this. A plain link means I read that page or a summary of it. **[x]** means I saw only a search excerpt, so check it before you rely on it. **J** marks my own judgement. I played none of these games for this report.

## 1. What the code does today

- The light pillar always stands on `hint()`. In `beam`, `channel` and `order`, that is the exact piece to touch next. The puzzle solves itself.
- Most realms repeat one shape: talk, do a task or two, win a ring game.
- Hunger, thirst and tiredness only fall. At zero the fox cannot run. Being well fed gives nothing.
- `World` has one player. The rule players are test bots for that one hero, not rivals.

## 2. Animal and fox games

- **Tunic.** Its paper-style manual gives each rule space according to [how vital it is](https://www.gamedeveloper.com/road-to-igf-2023/how-tunic-weaves-wondrous-unknowable-worlds-inspired-by-inscrutable-nes-manuals). Nintendo Life found some bosses unfair, but noted a [No Fail mode](https://www.nintendolife.com/reviews/switch-eshop/tunic) [x].
- **Okami.** The brush was called [one of its greatest strengths](https://destructoid.com/?p=27263) [x]. The helper was compared to Navi for [shouting obvious goals](https://www.tomsguide.com/us/okami-hd-switch,review-5642.html) [x].
- **Spirit of the North.** The fox [reacts too slowly](https://www.nintendolife.com/reviews/switch-eshop/spirit_of_the_north), and a short game felt long.
- **Stray.** Jumps need a prompt. Players [split over that](https://www.giantbomb.com/forums/general-discussion-30/should-stray-have-used-more-player-controlled-plat-1905216/) [x].
- **Endling.** Its story was praised. One critic wanted a better [core loop](https://opencritic.com/game/13393/endling-extinction-is-forever/reviews) [x].
- **Untitled Goose Game.** Villagers [put things back](https://www.vice.com/en/article/honks-vs-quacks-a-long-chat-with-the-developers-of-untitled-goose-game/). That turns mischief into play.
- **A Short Hike.** Feathers add [stamina for climbing and extra jumps](https://en.wikipedia.org/wiki/A_Short_Hike) [x]. The maker called the peak [the boss](https://www.pressreader.com/australia/edge/20200813/281556588171738), and the rest preparation [x].
- **Never Alone.** The pair's skills fit together, but the [computer partner was not much help](https://kotaku.com/never-alone-the-kotaku-review-1659789150).

**J:** Keep our free jump. Never slow the fox to look real. Point less. Let animals react more.

## 3. Light survival

- **Valheim.** Food is optional and [you never starve](https://www.thegamer.com/valheim-survival-game-food-rested-freezing-comfort-mechanics/), yet good food matters a lot [x].
- **Don't Starve.** Hunger is the [driving motive](https://www.pcgamer.com/uk/how-survival-games-get-hunger-and-thirst-wrong-and-how-to-fix-it) [x]. Players [loved or hated](https://articles.retroware.com/2022/01/19/the-uncompromising-history-of-dont-starve/) its harshness [x].
- **The Long Dark.** A documentary describes [impossible decisions](https://www.thetvdb.com/series/noclip/episodes/7514690) as its heart [x].
- **Rain World.** You must eat to hibernate, and rain is the clock. Critics disliked [rare checkpoints and repeated rooms](https://en.wikipedia.org/wiki/Rain_World). Its animals hunt and wander by themselves, which makes the world feel alive.

**J:** A need is fun when it opens a choice. It is a chore when it only refills a bar. Make fullness, warmth and sleep give powers. Merge thirst into food. Let cold shape the route, from fire to fire.

## 4. Party games

- **Mario Party.** Luck gives [weaker players a chance](https://www.gamespot.com/articles/how-nintendo-uses-luck-to-make-games-fun-for-every/1100-6465850/) [x]. Hidden luck at the end angers people. Jamboree's Pro Rules remove [Chance Time and hidden blocks](https://zeldauniverse.net/features/review-super-mario-party-jamboree/) [x], and [announce the bonus star early](https://gamesradar.com/games/puzzle/with-super-mario-party-jamboree-nintendos-finally-letting-you-cut-out-the-random-nonsense-thats-defined-its-multiplayer-games-for-decades) [x].
- **Fall Guys.** The team aimed for [half chaos, half skill](https://en.wikipedia.org/wiki/Fall_Guys), modes explained in three words, and funny falls. Rounds take [about two minutes](https://gamesradar.com/fall-guys-review) [x]. Players [hated being stuck in a bad team](https://www.gamespot.com/articles/everyone-hates-fall-guys-yellow-team-but-team-mini/1100-6480974/) [x]. Two team games were later [cut to 90 seconds](https://www.nme.com/gaming-features/every-fall-guys-minigame-ranked-2735920) [x].
- **Pummel Party.** [Bots fill any empty seat](https://store.steampowered.com/app/880940/Pummel_Party) [x].
- **Gang Beasts.** Funnier with four than two, but [laughs fade after about ten minutes](https://www.pcgamer.com/gang-beasts-review/), and its bots are infuriatingly strong.

**J:** Play 45 to 75 seconds. Explain in one line. Restart in under five seconds. Do not eliminate anyone early. Help the last fox openly, never by a secret star. Keep luck in the opening layout, not in the final score.

## 5. The Messenger

- **Cloudstep.** Hitting something in the air [gives the jump back](https://gamedeveloper.com/design/game-design-deep-dive-re-imagining-the-double-jump-in-i-the-messenger-i-). Fighting becomes travel. Each screen hides a fast path inside a slow one.
- **Time shift.** The switch from 8-bit to 16-bit later becomes a tool: warps [change the layout](https://en.wikipedia.org/wiki/The_Messenger_(2018_video_game)). Some critics found the second half slow and repetitive.
- **Death** costs a little money, taken by a small demon. One reviewer liked the idea but found him grating.

**J:** Both twists give one known thing a second meaning. Reusing a place needs new routes, not only new colours.

## 6. Chaos play

I found no interview with Josh of Let's Game It Out about his method.

- Goat Simulator [kept bugs that made physics fun](https://gamedeveloper.com/business/q-a-the-weird-wacky-success-that-is-i-goat-simulator-i-). Its makers do not advise that for every project.
- Coffee Stain reportedly [joked about calling the police](https://www.4gamers.com.tw/news/detail/67670/lets-game-it-out-built-a-fully-vertical-factory-in-satisfactory) over his Satisfactory factory [x].

**J:** A game is fun to break when rules apply everywhere, amounts have no polite limit, and the world keeps a straight face. Let these go absurd: rabbits, stacks, rolling stones, hats, followers. Protect these: saves, the way home, frame rate, other players' scores. The README measures about 1,000 moving animals per step, and 10,000 is too many. Cap movers near 800, then turn extra rabbits into scenery.

## 7. Flops and mixed results

- **Balan Wonderworld.** 80 suits, one function each, and some [take away your jump](https://www.nintendolife.com/reviews/nintendo-switch/balan_wonderworld).
- **Biomutant.** Constant narration, and [ideas that go nowhere](https://www.pcgamer.com/uk/biomutant-review/).
- **Everybody 1-2-Switch.** Introductions [longer than the games](https://digitaltrends.com/gaming/everybody-1-2-switch-review), and variants counted as new games.
- **Fe.** A singing animal, but one review says [short, repetitive play](https://www.commonsensemedia.org/game-reviews/fe) spoils it [x].

**J:** We share three of these risks: many kinds used once, much voice, and "harder cousins" counted as games.

## 8. What a fox is good at

| Fact | Verb |
|---|---|
| [Hearing seems the main sense](https://pmc.ncbi.nlm.nih.gov/articles/PMC3097881) for hidden prey | Stop, listen, aim |
| In high cover, jumps near north worked 72.5%, near south 60%, elsewhere under 18% (same study; the cause is not proven) | Line up, then pounce |
| Scatters food caches; one vixen found [90% of her own](https://www.wildlifeonline.me.uk/animals/article/red-fox-diet-killing-to-excess-caching), and foxes make decoys | Bury, remember, trick |
| [Twelve adult calls](https://ptes.org/get-informed/facts-figures/red-fox/), scent marks | Call, mark, answer |
| Dens in banks and old burrows; older young help with cubs (same page) | Squeeze, hide, raise |
| Tail for balance (common belief; I found no source) | Turn in the air |

**J:** A human hero sees and hits. A fox senses, waits, and then commits once.

## 9. Progression

- **Hollow Knight.** Charms compete for [few notches](https://saschb2b.github.io/game-mechanics/games/hollow-knight/charms-and-notches). Good ones change how you play.
- **Tunic and Outer Wilds.** The player learns, not the hero. Outer Wilds wanted players to [collect only knowledge](https://www.gamesradar.com/the-making-of-outer-wilds) [x].
- **Celeste.** A [small fixed move set](https://en.wikipedia.org/wiki/Celeste_(video_game)), new objects in the levels, and assist options.
- **Skyrim.** PC Gamer called several perk trees [phoned in](https://www.pcgamer.com/skyrims-perks-reworked) [x]. Players complain of plain percentages.
- **Hades.** Pick [one of three](https://en.wikipedia.org/wiki/Hades_(video_game)) for this run. Small choice, big variety.
- **Path of Exile.** The web is [its identity](https://archive.rpgamer.com/games/poexile/poexile/poexileint.html) [x], but it filled one writer [with dread](https://pcgamer.com/games/rpg/path-of-exile-2s-huge-passive-skill-tree-used-to-scare-me-but-now-ive-started-treating-it-as-open-world-character-creation-ive-fallen-in-love-with-the-whole-thing) [x].

**One odd rule.** Baba Is You makes [rules into blocks](https://www.redbull.com/ng-en/baba-is-you-interview) [x]. In [Superhot](https://en.wikipedia.org/wiki/Superhot) time moves when you move [x]. In [Katamari](https://en.wikipedia.org/wiki/Katamari_Damacy) smaller things stick, and its maker ignored advice to add complexity. Snake Pass has no jump, and its team [cut other features](https://gamedeveloper.com/design/the-risks-and-rewards-of-developing-indie-games-with-unusual-controls) to protect the movement. Tumbleseed combined odd controls with high difficulty and lost players (same article).

**Recommendation (J).** No experience points. Nine skills in three short lines: Nose, Paws, Voice. An animal teaches each one after you use its idea in play. Wear three, and swap them free at any den. Each skill adds a verb or a trade, never "+10%". Example: Light Feet crosses thin ice, but you cannot push stones. As data, it patches the hero's components and names the skills it needs. A new verb still needs engine code once. Turn skills off in party games. Our one odd rule should be: **stand still and the world tells you more.**

**Five combinations.** I know of no fox game with these, but did not search for each one. All J.

1. **Superhot + hearing.** Alone, time slows while you stand still, and sounds become visible rings.
2. **Baba + scent marks.** Mark a thing "home", "food" or "danger". Every animal then treats it that way.
3. **Katamari + family.** Kits, frogs and rabbits cling to you. A bigger bundle opens heavy doors but cannot hide.
4. **Cloudstep + snow hunting.** Each correct blind pounce gives the next one. Cross a whole valley without landing.
5. **Outer Wilds + caching.** Bury something in autumn. Half a year later, in Home Valley, it has become a tree, a bridge or a thief's den.

## 10. The 15 mechanics (all J)

**1st** means do first. **S** means strange or the opposite of usual.

| # | Mechanic and how it works | Extends | Cost | Why |
|---|---|---|---|---|
| 1 **1st** | **Sniff view.** Hold a key: colours fade, scent trails show. The pillar appears only on request | `hint`, `dig` | Medium | Gives puzzles back to the player |
| 2 **1st** | **Blind pounce.** Mice move unseen under snow. Listen, line up, leap | `Prey`, `Pile` | Medium | The most fox-like act there is |
| 3 **1st** | **Bounce pounce.** A hit in the air gives the pounce back | pounce, `Struck` | Small | Makes travel a skill |
| 4 **1st** | **Good needs.** Full, warm and rested each give a power. Empty only removes it | `Needs`, `Rests` | Small | Ends the chore |
| 5 **1st** | **Party round.** Eight foxes, 60 seconds, bots fill seats, instant rematch | `Arena`, `bot` | Large | Every party idea depends on it |
| 6 | **Food cache.** Bury food anywhere. Badgers may steal it; decoys fool them | `Carry`, `dig` | Medium | Planning without menus |
| 7 | **Yip.** Call, and kits answer from their direction. Owls hear it too | `guide`, `Watches` | Small | Risk for information |
| 8 | **Tail turn.** Swing the tail in the air to change direction once | tail, `Jump` | Small | More depth, no new key |
| 9 | **Fox holes.** Tight tunnels join dens. Big animals cannot follow | `Rests`, `Portal` | Medium | Small size becomes power |
| 10 | **Trouble list.** Steal the basket; its owner puts it back | `Act`, `Wander` | Medium | Neighbours become toys |
| 11 **S** | **Rabbit flood.** Feed one and two more come. Near 800 they carry you | `herd`, `Platform` | Large | The story people will share |
| 12 **S** | **Animal tower.** Followers stack on your back. Height reaches things; wobble drops them | `Follow` | Medium | Silly and useful |
| 13 **S** | **Get caught on purpose.** An owl carries you to a nest you cannot reach otherwise | `Watches` | Small | Failure becomes a route |
| 14 **S** | **Do nothing.** Lie still for ten seconds and shy animals come and show secrets | `fears`, `Secret` | Small | Rewards calm |
| 15 **S** | **Loser's gift.** Last place picks the next game's weather or odd rule | `Arena`, `Weather` | Small | Open catch-up, no fake points |

## 11. Eight party games (all J)

For all: 60 seconds, eight foxes, bots fill empty seats, nobody is out. Bots should miss and hesitate like people. Late joiners take over a bot.

1. **Trail run.** Race through flags; short cuts need a good pounce.
   Falling costs two seconds. Foxes behind get a wind at their back that all can see.
2. **Fox soccer.** Push a big ball into the other den; a tail swing shoots.
   Four against four, teams change each round. The ball grows for the last 15 seconds.
3. **Mouse rush.** Pounce on mice for one point; the golden mouse gives three.
   A miss leaves you stuck nose down for a second.
4. **Tail tag.** Hold the ribbon to earn points each second.
   A pounce steals it. The new holder is safe for two seconds.
5. **Thin ice.** Tiles crack after you step on them; collect gems.
   Falling in costs a gem and three seconds, then you return.
6. **Cache thieves.** Bury three snacks in 20 seconds, then dig up those of others.
   Your own safe snacks and stolen ones score the same. One decoy each.
7. **Rabbit pile.** Lead rabbits to your den; walk, because running scatters them.
   Rabbits in rival dens can be lured out until the bell.
8. **Freeze, owl!** Run for the feather while the owl looks away.
   If it sees you move, you go back five steps. Each feather is a point.
