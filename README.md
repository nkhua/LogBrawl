# Log Brawl

## Start the game on Windows

1. Open the **Log Brawl** folder in File Explorer.
2. Double-click **Play Log Brawl.cmd**.
3. Leave the command window open while you play. The first launch installs project dependencies and can take a moment.
4. Open the local address printed by Vite in Chrome or Edge. The launcher also asks Vite to open the game automatically.
5. To stop the server, return to the command window and press **Ctrl+C**.

If Windows asks which app should open the `.cmd` file, choose **Windows Command Processor**.

## Play

Press **Play!** and pick your fighters. There are four slots, and each is a player, a CPU or off. Press any button on a controller to join; the keyboard has room for two. Click a slot, or press △ / R, to add CPUs, and □ / T to change how good they are. When everyone is in, press Ready and choose a map. You can play with two, three or four, and pick the same fighter twice.

**Press C, or Create on a PS5 controller, for the full guide**: a labelled picture of your controller, every fighter's moves, and how combos work.

| Action | Left hand side | Right hand side | PS5 | Xbox |
|---|---|---|---|---|
| Move | A / D | Left / Right | Left stick or D-pad | Left stick or D-pad |
| Jump, again in the air | W | Up | □ or △ | X or Y |
| Fast fall or drop | S | Down | Down | Down |
| Attack | F | J | ○ | B |
| Special (see below) | G | K | ✕ | A |
| Dodge, or roll with a direction | R | I | R2 / L2 | RT / LT |
| Ultimate | H | L | R1 | RB |
| Taunt | T | O | L1 | LB |
| Quick smash | | | Right stick | Right stick |
| Pause | Esc | Esc | Options | Menu |
| Guide | C | C | Create | View |
| Sound, music | M, N | M, N | | |

That is the Smash-style layout. The Controls page of How to play has a button that switches to Classic: □ attack, ○ special, ✕ jump, △ ultimate, R1 / R2 / L2 dodge.

Special changes with the direction you hold: nothing for the fighter's own special, sideways to dash, up in the air to recover. Off the edge of the map it is always the recovery.

| Fighter | Special | |
|---|---|---|
| Hogarth | Bass drop | Shoves away everyone around him |
| IP | Tidal wave | Rolls along the floor through everyone |
| Sriracha | Hot sauce | Four quick squirts. Down + special is the firewall |
| Tank | Jug toss | Soaks, slows and leaves a puddle. Hold it to throw further. See below |
| Jov1n0 | Spiral | A fast, flat football |
| Efam | Rescue ring | Comes back, and can hit both ways |
| Ricky | Dumbbell | Short range, heavy, bounces once |

Tank has the first full set of four, all from the same jug. The others get theirs one at a time.

| Tank | Special | |
|---|---|---|
| Neutral | Jug toss | Hold to throw further and harder |
| Side | One rep max | Runs in, picks someone up, does a rep with them and throws them the way you hold |
| Up | Milk geyser | Rides the jet up. It hits whoever is underneath and leaves a puddle |
| Down | Chug | Heals 14%, and his next hit is 30% stronger. Any hit interrupts it |

To pair a PS5 controller, hold **Create** and the **PS button** together until the light bar flashes, then pick it in the computer's Bluetooth settings. Use Chrome or Edge. Four is the most a browser can see. If one drops out the match pauses, and it takes its seat back when it reconnects.

## Fighters

| Name | Id in the code | What sets him apart |
|---|---|---|
| Hogarth | `sam` | All-rounder with long kicks |
| IP | `ip` | Slow on the ground, fast in the air, hits hard |
| Sriracha | `nathan` | Light and floaty, best recovery, Down + special is a firewall |
| Tank | `owen` | Slowest and heaviest. Light hits can't stop his side attack, and every special comes out of a milk jug |
| Jov1n0 | `jovin` | Fastest, three jumps, light in both directions |
| Efam | `ethan` | Longest reach, slow to swing |
| Ricky | `ricky` | Average reach, strong up close, a little heavier than most |

## Maps

| Map | Layout |
|---|---|
| GL's Basement | Ping-pong table, mini fridge, TV and a hanging shelf |
| Aldershot | Three bleachers up to the scoreboard, goalpost on the right |
| Right Winger | A walk-off: no edges to fall from. You can only be launched out the sides or the top |
| Burlington Beach | The smallest map: a giant sandcastle in the lake. The water holds you up for a while and gives you one more jump |
| Wendy's | The widest map: one long sign and a drive-thru on each side |
| Gas | Three pumps under a canopy that is a whole second floor |
| McNeill House | A double room: two loft beds, a fridge, a dresser and a shelf |
| Mapleview Mall | Up the escalator, over the kiosk, across the food court |
| Shawarma Big Boss | Pickle buckets to a patio umbrella to the top of the spit |
| Train Station | Shelter, ticket machine, departures board, luggage and a lift |
| The Sim | A golf simulator. A walk-off, like Right Winger |

The signs and mascots on the maps are our own drawings, not the logos of the real places.

## Combos

A hit that **lands** can be cut short into the next move three ticks later. A miss plays out in full. The table is `links` in `src/moves.ts`. Each move counts once per string, and hits past the third get weaker, so nothing loops.

| String | PS5 |
|---|---|
| The one to learn | ○ ○ ↓○ □ ○ |
| Off a dash | →✕ □ ○ |
| Straight up | ↓○ □ ↑○ ↑✕ |
| Finisher | ○ ○ →○ |

A side attack that comes out of another hit skips its wind-up. `npm test` plays all four with every fighter and checks that the target never gets to act in between.

## Percent and rage

Percent cuts both ways. The higher yours is, the further every hit sends you, and the climb gets steeper past 60%. From 35% you also start hitting harder. That is rage: at 150% you deal 40% more damage and launch 16% further. Losing the stock clears it.

As a guide, Hogarth's uncharged side attack from the middle of the basement knocks out another Hogarth at about 105%. If the attacker is at 150%, it knocks out at about 80%.

## Ultimates

The yellow meter fills from dealing and taking damage, slower the more people are playing. When it is full, a target appears over everyone you would hit. If nobody is marked, pressing it shows your reach and keeps the bar.

| Ultimate | Who it hits |
|---|---|
| Heartbreaker (Hogarth) | Everyone in front, up to 9 units |
| Valedictorian (Sriracha) | Everyone within 7 units, both sides, falls asleep |
| Friend Zone (Jov1n0) | The nearest person in front, up to 7 units |
| Seven Hours in Bed (Efam) | The nearest person in front, up to 7 units |
| Seeing Red (Ricky) | Everyone within 5.6 units, both sides, eight punches each and a slam |
| Cookie Monster (IP) | Powers him up for 20 seconds. Press again up close to swallow someone |
| Glute Overload (Tank) | Turns him into a bouncing hazard |

Someone who has been eaten comes back out as a cookie. The cookie can roll and hop but not attack, for up to 7 seconds. Hitting IP while his mouth is full sets the meal free. Asleep, stunned or a cookie: mash to break out sooner.

## Good to know

Presses are remembered for 8 ticks, so an early input still comes out. Falling close to either end of the main floor grabs the ledge. Move inward to climb, jump to leap up, or hold down or outward to let go. You get one upward recovery and one air dodge per airtime. There is a long drop under every map except Right Winger and The Sim, so keep your jump and your recovery and you can come back from nearly the bottom.

The results screen is a scene staged by the winner, with the people who were actually beaten, on the map they were beaten on. Its lines are at the top of `src/victory.ts`.

## Adding a map

Maps are painted by `python3 art/maps.py [id]` (needs `pip install cairocffi pillow`). Each has a backdrop, `map-<id>`, one cut-out holding all its platforms, `set-<id>`, and the ride that brings back a knocked-out fighter, `lift-<id>`. The platforms are drawn in the same units as `floors`, so if you move a floor, move its drawing too.

Add one entry to `src/stages.ts` and a painter with the same id to `art/maps.py`. The map appears on the map screen with its own thumbnail. Set the platforms (`floors`), the KO box (`blast`) and the dust colours. Keep the first floor at `x: 0, y: 0`: its ends become the ledges. Give it `water` for a lake below, or `open: true` for a floor that runs off both sides.

## Adding a fighter

1. Draw a 1254 x 1254 sheet of 16 poses in the order listed at the top of `src/looks.ts`, and save it as `public/<id>-frames.webp` with a transparent background. Add a victory pose to the ultimate sheet and a cut-in.
2. Add the crops, portrait boxes and colours to `src/looks.ts`.
3. Add a move set to `src/moves.ts` (`throw` is his special), an entry to `roster` in `src/characters.ts` with a `shot` saying what the special sends out, how that looks in `shotArt` in `src/effects.ts`, and his scene and lines to `src/victory.ts`. The fighter then appears on the select screen.
4. Add one animation clip per move to `clips` in `src/motion.ts` and trails to `arcs` in `src/effects.ts`. Until you do, the fighter borrows Hogarth's.

`ult` must be one of the seven kinds in `src/characters.ts`. A new kind of ultimate needs code in `runUltimate` in `src/game.ts` and in the view.

`npm test` checks that every fighter has art and that every pairing finishes a match on every map.

## Development

This project uses Node.js and npm. From the project folder:

- `npm install` installs dependencies locally.
- `npm run dev` starts the development server.
- `npm test` runs the combat and animation tests.
- `npm run build` type-checks and creates production files in `dist`.
- `node smoke.mjs` plays the real page in installed Chrome, mistakes included, and saves screenshots in `.check`.

| File | Holds |
|---|---|
| `src/characters.ts` | The roster: names, speed, weight, gravity, attack pace and ultimate. |
| `src/stages.ts` | The maps. |
| `src/looks.ts` | Art crops, portraits and colours for each fighter. |
| `src/menu.ts` | Main menu, fighter select and map select. |
| `src/moves.ts` | Damage, timing, hitboxes and launch for every attack, and which moves combo. Balance here first. |
| `src/game.ts` | The 60-tick simulation. Same seed and inputs always give the same match. `ultPace` sets how fast ultimates play, `reach` how far they go and `fill` how fast the meter fills. |
| `src/ai.ts` | CPU opponents. The `skill` table sets the three levels. |
| `src/motion.ts` | Keyframes that bend, stretch and spin each illustrated pose. |
| `src/view.ts` | Three.js stage, sprites, camera and ultimates. |
| `src/effects.ts` | Swing trails, impacts, dust, KO blasts and cut-ins. |
| `src/audio.ts` | Synthesised sound effects. |
| `src/music.ts` | The menu and battle songs, played live. Each map sets its own key, tempo and lead. |
| `src/controllers.ts` | Gamepads: joining, seats, button names and rumble. |
| `src/guide.ts` | The How to play pages. |
| `src/victory.ts` | The results scenes and what everyone says. |
| `src/main.ts` | Input, match loop, pause and HUD. |

Full-size source art is in `art`. The game loads the compressed copies in `public`. After changing Sam's art run `python3 art/airpods.py`, after changing Efam's run `python3 art/ethan_hair.py` (needs `scipy` and `cairocffi`), and after changing Jovin's run `python3 art/jovin_eyes.py`: they add the AirPods, the haircut and a clean far eye. Ricky is built from Tank's drawings by `python3 art/ricky.py`, posed in `art/ricky_poses.py`.

The game runs in a current Chrome or Edge browser with WebGL 2 enabled. This prototype supports local play for up to four and CPU matches. It has no online multiplayer yet.
