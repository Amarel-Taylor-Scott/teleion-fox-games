# Visual audit, December 22, 2026
One question: in real play, does anything look broken? Pictures were taken with `tools/film/shoot.py PLAN OUT still` (seed `fox`, 960 by 540, desktop picture quality) and every sheet was looked at. "Mark" is the picture number in a shot of 30 pictures a second. "Game camera" means `"keepcam":true`, "robot" means `"auto":true`: the game's own guide plays.

Fixes are only in `src/view.mjs` and `src/fox.mjs`: how things are drawn. No rule, no position in the world and no pack was changed.

## What was wrong
| Place | What is wrong | How bad | How to see it again | State |
|---|---|---|---|---|
| Everywhere, all heroes: roll | The stretched body turned about a point near the ground: head and half the body went under the earth | breaks the scene | FoxValley, run one second, then `curl` for 0.1 s, camera from the side, marks 24 to 46 | **fixed**: tucks into a ball, turns above the ground, ends on its feet. Seen for Rowan, Skitter, Burdock |
| Everywhere: climb | The climber hung up to a metre beside the trunk, stiff legs, tail and hind paws in the earth at the start | breaks the scene | SunbeamCanopy, `"start":["~SkyTree",5.5,1],"life":[["climb","~SkyTree"]]`, camera from the side | **fixed**: on the bark, paws step with the height, tail bends off the ground. Seen for Rowan, Skitter, and Rowan on a pine |
| Everywhere: walking into a wall or trunk | The head, for the bear the whole front half, went through. The rules know a circle of 0.35 m, the drawn animal has a long face | breaks the scene | FoxValley, stand 2 m from a cottage or trunk and hold the stick towards it for 3 s, Rowan and Burdock | **fixed for foxes and heroes**: drawn back so far that the nose stays outside. **Open** for deer, beavers and others (0.1 to 1.5% of moments by land) |
| Party, start of a small game | All players stood in one spot, four bodies in one lump | breaks the scene | Party, 3 computer foxes, first small game, countdown | **fixed** near the player: a lane each. Seen in The hare race |
| Party, small games | Another player's head could fill the picture | breaks the scene for a moment | Canopy rings, about 2 s after the start | **fixed**: another fox is not drawn while it is nearly in the camera. The new code ran in one game only |
| Frostspine, scene "What the ice kept" | In story play the camera went through Rowan's fur, the picture was only orange | breaks the scene | Frostspine, `"mode":"story"`, robot, mark 1470 | **partly fixed**: scene cameras are now pushed out of bodies. The film run alone is clean; the exact story moment was not filmed again |
| Same scene, second shot, "You took your time." | Lark speaks and we see her from behind, tail in the lens | noticeable | `"setup":"void foundry.film('RescueFilm')"`, marks 200 to 420 | **fixed afterwards** (was: camera side in `tools/make_packs.py` (`RescueFilm`, second shot: try a positive z) |
| SunbeamCanopy, scene "The light on the mountain", last shot, "Home?" | Lark stands between the camera and Rowan, faces in each other, Rowan's head cut off. This is the end of the story | breaks the scene | SunbeamCanopy, `"mode":"story"`, robot, mark 2130 | **fixed afterwards** (was: camera in `make_packs.py` (`LampFilm`, third shot). Also `meet` in `src/app.mjs` puts them 1.75 m apart; two muzzles need about 1.9 m |
| Party board | Players on the same space stand inside each other, worst at the start | breaks the scene | Party, 3 computer foxes, first roll | **fixed afterwards**: side by side, two rows from five on. Was: places on a space (`pos`) in `src/party.mjs` are closer together than a body is wide |
| Everywhere: curl | "Curled up" was a flattened, tilted, standing fox, with the tail in the ground | noticeable | FoxValley, `curl` held, marks 8 to 60 | **fixed**: lies down, paws in front, tail round the side. Seen for Rowan, Burdock, Skitter, Tumble |
| After a small game, and in scenes | The fox hung in the air in mid leap behind the end card | noticeable | LilyHop, ThinIce, robot, marks 330 to 1190 | **fixed**: comes down and stands. Seen in both |
| Flying games before the start | The fox stood upright in empty air | noticeable | StormRings, start card | **fixed**: stretched out as in flight |
| Birds at rest (owl, crane, swallow) | Wings pointed straight up like horns; a sitting crane looked like a sailing boat | noticeable | FoxValley roam mark 30; OwlWatch | **fixed**: folded. Guard owls that hang in the air now beat their wings |
| Pines and giant trees | A thin bright slit from top to bottom, the sky seen through the trunk | noticeable | SunbeamCanopy, BranchRun mark 330 | **fixed**: the seam was torn by a minus zero. Seen on a giant tree; pines use the same code |
| Skitter's ear tufts | Stayed in the air when the ears turned | small | Skitter, roll, mark 38 | **fixed** |
| All lands: gate at the end | Friends walk through the stone posts: head on one side, tail on the other | noticeable | StillRiver, roam, robot, marks 480 and 1640 | open: the gate has no solid posts. In ordinary walking it is rare; the robot circles there |
| StillRiver | The dammed water ends in a straight line in the middle of the river, two blues | noticeable | StillRiver, `"mode":"story"`, robot, marks 1800 and 2460 | open: the pond needs a soft edge or an end hidden by the bank |
| FoxValley | A crane sits down inside a fox | noticeable, rare | FoxValley, roam, mark 30, lower left | **fixed afterwards**: a sitting bird counts as a body |
| HomeValley | The end den is not solid: foxes stand inside it, a tail through the wall | noticeable | HomeValley, roam, robot, marks 240 to 1850 | open |
| KitMeadow and others | Animals walk through berry bushes | small | KitMeadow, story, robot, mark 800 | open, perhaps wanted |
| Faces very close | Fur breaks the mouth line into dark crumbs | small | any scene close up, HomeValley story mark 1140 | open: shorter fur around the mouth |
| Saved tails | Read as leaves or insect wings from some sides | small | FoxValley, `"tails":3`, roam | open, a matter of taste |
| Tumble's mask | From the side the dark patch stands out from the face like a lump | small | Tumble, run, camera from the side | open |
| Scarves | Loose end sinks into the fur, a red or blue dot is left; dark hairs through the band | small | `foundry.view.show(w,['RedScarf'])` | open |
| FoxValley | Grass grows through the white water of a law ring | small | FoxValley, story, mark 150 | open |
| Signs | The name above a ring is cut off by the upper edge when you stand near | small | CrystalCaverns and Wildlands, story, mark 150 | open |
| Party | A "+3" from the board stayed on the next pages. It counts pictures, not seconds, and this computer was slow | small | Party, after a coin space, slow computer | open: `float` in `src/party.mjs` |
| Walking against a wall | The legs go on walking on the spot | small | as above | open |

## Measured
| Check | Result |
|---|---|
| `tests/feet`, `gait`, `life`, `clip`, `bodies`, after all fixes | 40 of 40 pass. They test the rules and the fox model; none of them looks at `src/view.mjs` |
| `tools/clip.mjs`, nine lands and 32 small games | clean |
| `tools/audit/bodies.mjs secs=20`, nine lands | 0 to 3.3% of moments, mostly 0.10 to 0.14 m; worst 0.34 m (Emberwood, stag and Fernlet) |

These auditors measure the body the rules know. They cannot see heads, tails, scene cameras, the party board, or the roll and climb faults above. That is why they were clean.

## Looked at and found right
Run of all five heroes and walk of Rowan, Tumble and Burdock in pictures 0.1 s apart: paws hold. Pounce, jump, glide, stop, sharp turn, tail swing. Swimming of Rowan and Burdock. Digging of Rowan (a heap of earth). Walking deer, beaver, frog and otter. Shadows by day and at night (FireflyMarsh and CrystalCaverns are always dark). The Kingdom while walking and swimming. Hats and crowns on three body sizes, apart from the scarves.
Small games seen, 18: HareRace, LilyHop, FoxSoccer, MouseRush, TailTag, ThinIce, RabbitPile, SalmonLeap, SkyRings, IceSlide, TrailRun, PieNight, BranchRun, HoneyRun, OwlWatch, EchoStones, BucketBrigade, CacheThieves; and the starts of StormRings and CanopyRings.

## Not checked
- The other 12 small games in pictures; three of the four party boards; a whole party; online play with real people.
- Walk of Lark and Skitter (sheets made, not looked at). Tumble and Burdock climbing, Tumble and Lark rolling, digging of the others.
- Day against night in the same land; the eight other art styles; the small screen version (less fur, fewer pictures).
- Flicker: only single pictures were seen, no film at full speed. Speed was not measured, the computer was overloaded.
- The changed drawing with blocks, in the grove and with friends online. The nose fix moves only the drawing, by up to 0.8 of the body size, so near a wall a fox is drawn a little behind its place in the rules.
- The pictures are in a scratch folder and will be lost. `dist/` was built before the fixes: build again before showing or publishing.
