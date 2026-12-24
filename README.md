# Log Brawl

## Start the game on Windows

1. Open the **Log Brawl** folder in File Explorer.
2. Double-click **Play Log Brawl.cmd**.
3. Leave the command window open while you play. The first launch installs project dependencies and can take a moment.
4. Open the local address printed by Vite in Chrome or Edge. The launcher also asks Vite to open the game automatically.
5. To stop the server, return to the command window and press **Ctrl+C**.

If Windows asks which app should open the `.cmd` file, choose **Windows Command Processor**.

## Play

Pick **Versus CPU** or **2 Players**, choose your fighters, then choose a map. Mirror matches are allowed. The keyboard, mouse and gamepad all work in every menu. In the menus Player 1 uses A / D, F to pick and G to go back; Player 2 uses the arrows, J and K. Press R on the fighter screen to change the CPU level.

| Map | Layout |
|---|---|
| HQ - Jovin's Basement | Folding tables, with the ping-pong table on the left and a higher TV on the right |
| Aldershot High School | Football field: bleachers climb on the left, goalpost crossbar on the right |
| Right Wingers Lot | A low car roof, a higher van roof and a street lamp between them |
| Burlington Beach | The smallest map: lifeguard chair and beach umbrella |
| Wendy's Lot on Plains | The widest map, with one long road sign over the middle |
| Esso by Aldershot | Two gas pumps under a canopy that is a whole second floor |
| Timber Falls | Two side logs |
| Moonlit Stack | Shorter main log with three perches |
| Sunset Drift | One log that drifts from side to side and carries you |

| Action | Player 1 | Player 2 | PS5 pad | Xbox pad |
|---|---|---|---|---|
| Move | A / D | Left / Right | Left stick or D-pad | Left stick or D-pad |
| Jump or double jump | W | Up | ✕ | A |
| Fast fall or drop | S | Down | Down | Down |
| Attack | F | J | □ | X |
| Dash, or recovery in the air | G | K | ○ | B |
| Dodge, or roll with a direction | R | I | L2 / R1 / R2 | LT / RB / RT |
| Ultimate | H | L | △ | Y |
| Taunt | T | O | L1 | LB |
| Quick smash | | | Right stick | Right stick |
| Pause | Esc | Esc | Options | Menu |
| Mute | M | M | | |

## Controllers

Two controllers can play at once, one per fighter, and either player can stay on the keyboard. Press any button to join. If a pad drops out the match pauses, and it takes its seat back when it reconnects.

To pair a PS5 controller, hold **Create** and the **PS button** together until the light bar flashes, then pick it in the computer's Bluetooth settings. Use Chrome or Edge.

One attack button gives seven attacks:

| Input | Sam | IP |
|---|---|---|
| Tap attack three times | Knee, snap kick, roundhouse | Jab, slap, backhand |
| Side + attack, hold to charge | Golden boot | Tidal slap |
| Down + attack | Sweep, launches upward | Scoop, launches upward |
| Attack in the air | Flying kick | Belly flop |
| Up + attack in the air | Flip kick | Breach |
| Down + attack in the air | Stomp, spikes downward | Cannonball, spikes downward |

## Percent and rage

Percent cuts both ways. The higher yours is, the further every hit sends you, and the climb gets steeper past 60%. From 35% you also start hitting harder. That is rage: at 150% you deal 40% more damage and launch 16% further. The badge under your percent shows the damage bonus, and flames and a red glow show it on the fighter. Losing the stock clears it.

As a guide, Sam's uncharged side attack from the middle of Timber Falls knocks out at about 105%. If Sam is at 150%, it knocks out at about 80%.

## Good to know

Presses are remembered for 8 ticks, so an early input still comes out. Falling close to either end of the main log grabs the ledge. Move inward to climb, jump to leap up, or hold down or outward to let go. You get one upward recovery and one air dodge per airtime.

The yellow meter fills from dealing and taking damage. Sam's Heartbreaker sends the crowd through his rival. IP's Cookie Monster knocks nearby rivals back and gives him 20 seconds of extra speed, damage, launch power, size and weight.

Once during those 20 seconds, IP can press Ultimate again to inhale. If he catches his rival he chews them up and spits out a cookie. The cookie is still playable: it can roll and hop but not attack, for up to 7 seconds. Each hit IP lands takes a bite and heals him 6%. Mashing buttons breaks out sooner, and the burst knocks IP away if he is close. To avoid being eaten, run from the edge of his reach, dodge, or hold the ledge. A miss leaves his one meal unused but needs a short breather.

The other four ultimates: Nathan's Valedictorian puts his rival to sleep. Owen's Glute Overload turns him into a bouncing hazard. Jovin's Friend Zone walks his rival off and launches them. Ethan's Seven Hours in Bed ends in a slap that stuns. Nathan also has a firewall on Down + dash that shrugs off attacks and reflects thrown balls.

## Adding a map

The Burlington maps are painted by `python3 art/maps.py` (needs `pip install cairocffi pillow`). Each has a backdrop, `map-<id>`, one cut-out holding all its platforms, `set-<id>`, and the ride that brings back a knocked-out fighter, `lift-<id>`. The platforms are drawn in the same units as `floors`, so if you move a floor, move its drawing too. Set `set: true` to use painted platforms, and `dust` for solid ground instead of water.

Add one entry to `src/stages.ts`. It appears on the map screen with its own thumbnail. Set the logs (`floors`), the KO box (`blast`), the background file and the colours. Keep the first log at `x: 0, y: 0`: its ends become the ledges. Give any other log `sway` and `period` to make it drift. A new background is a 16:9 `.webp` in `public`.

## Adding a fighter

1. Draw a 1254 x 1254 sheet of 16 poses in the order listed at the top of `src/looks.ts`, and save it as `public/<id>-frames.webp` with a transparent background. Add a victory pose to the ultimate sheet, a cut-in and a results poster.
2. Add the crops, portrait boxes and colours to `src/looks.ts`.
3. Add a move set to `src/moves.ts` and an entry to `roster` in `src/characters.ts`. The fighter then appears on the select screen.
4. Add one animation clip per move to `clips` in `src/motion.ts` and trails to `arcs` in `src/effects.ts`. Until you do, the fighter borrows Sam's.

`ult` must be one of the six kinds in `src/characters.ts`. A new kind of ultimate needs code in `runUltimate` in `src/game.ts` and in the view.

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
| `src/characters.ts` | The roster: speed, weight, style and ultimate. |
| `src/stages.ts` | The maps. |
| `src/looks.ts` | Art crops, portraits and colours for each fighter. |
| `src/menu.ts` | Main menu, fighter select and map select. |
| `src/moves.ts` | Damage, timing, hitboxes and launch for every attack. Balance here first. |
| `src/game.ts` | The 60-tick simulation. Same seed and inputs always give the same match. `ultPace` sets how fast ultimates play. |
| `src/ai.ts` | CPU opponents. The `skill` table sets the three levels. |
| `src/motion.ts` | Keyframes that bend, stretch and spin each illustrated pose. |
| `src/view.ts` | Three.js stage, sprites, camera, water and ultimates. |
| `src/effects.ts` | Swing trails, impacts, dust, KO blasts and cut-ins. |
| `src/audio.ts` | Synthesised sound effects. |
| `src/music.ts` | The menu and battle songs, played live. Each map sets its own key, tempo and lead. |
| `src/controllers.ts` | Gamepads: joining, seats, button names and rumble. |
| `src/main.ts` | Input, match loop, pause and HUD. |

Full-size source art is in `art`. The game loads the compressed copies in `public`. After changing Sam's art run `python3 art/airpods.py`, and after changing Ethan's run `python3 art/ethan_hair.py` (needs `scipy` and `cairocffi`): they add his AirPods and his haircut.

The game runs in a current Chrome or Edge browser with WebGL 2 enabled. This prototype supports local play and CPU matches. It has no online multiplayer yet.
