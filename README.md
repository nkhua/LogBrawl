# Log Brawl

## Start the game on Windows

1. Open the **Log Brawl** folder in File Explorer.
2. Double-click **Play Log Brawl.cmd**.
3. Leave the command window open while you play. The first launch installs project dependencies and can take a moment.
4. Open the local address printed by Vite in Chrome or Edge. The launcher also asks Vite to open the game automatically.
5. To stop the server, return to the command window and press **Ctrl+C**.

If Windows asks which app should open the `.cmd` file, choose **Windows Command Processor**.

## Play

Choose Sam or IP for Player 1, then select **VS CPU** (Easy, Normal or Hard) or **2 Players**. Arrow keys and Enter, or a gamepad, work in every menu.

| Action | Player 1 | Player 2 | Standard gamepad |
|---|---|---|---|
| Move | A / D | Left / Right | Left stick or D-pad |
| Jump or double jump | W | Up | A |
| Fast fall or drop | S | Down | Down |
| Attack | F | J | X |
| Dash, or recovery in the air | G | K | B |
| Dodge, or roll with a direction | R | I | LB / RB |
| Ultimate | H | L | Y |
| Pause | Esc | Esc | Start |
| Mute | M | M | |

One attack button gives seven attacks:

| Input | Sam | IP |
|---|---|---|
| Tap attack three times | Knee, snap kick, roundhouse | Jab, slap, backhand |
| Side + attack, hold to charge | Golden boot | Tidal slap |
| Down + attack | Sweep, launches upward | Scoop, launches upward |
| Attack in the air | Flying kick | Belly flop |
| Up + attack in the air | Flip kick | Breach |
| Down + attack in the air | Stomp, spikes downward | Cannonball, spikes downward |

Damage makes you fly further. Presses are remembered for 8 ticks, so an early input still comes out. Falling close to either end of the main log grabs the ledge. Move inward to climb, jump to leap up, or hold down or outward to let go. You get one upward recovery and one air dodge per airtime.

The yellow meter fills from dealing and taking damage. Sam's Heartbreaker sends the crowd through his rival. IP's Cookie Monster knocks nearby rivals back and gives him 20 seconds of extra speed, damage, launch power, size and weight.

Once during those 20 seconds, IP can press Ultimate again to inhale. If he catches his rival he chews them up and spits out a cookie. The cookie is still playable: it can roll and hop but not attack, for up to 7 seconds. Each hit IP lands takes a bite and heals him 6%. Mashing buttons breaks out sooner, and the burst knocks IP away if he is close. To avoid being eaten, run from the edge of his reach, dodge, or hold the ledge. A miss leaves his one meal unused but needs a short breather.

## Development

This project uses Node.js and npm. From the project folder:

- `npm install` installs dependencies locally.
- `npm run dev` starts the development server.
- `npm test` runs the combat and animation tests.
- `npm run build` type-checks and creates production files in `dist`.
- `node smoke.mjs` plays the real page in installed Chrome, mistakes included, and saves screenshots in `.check`.

| File | Holds |
|---|---|
| `src/moves.ts` | Damage, timing, hitboxes and launch for every attack. Balance here first. |
| `src/game.ts` | The 60-tick simulation. Same seed and inputs always give the same match. |
| `src/ai.ts` | CPU opponents. The `skill` table sets the three levels. |
| `src/motion.ts` | Keyframes that bend, stretch and spin each illustrated pose. |
| `src/view.ts` | Three.js stage, sprites, camera, water and ultimates. |
| `src/effects.ts` | Swing trails, impacts, dust, KO blasts and cut-ins. |
| `src/audio.ts` | Synthesised sound effects. |
| `src/main.ts` | Input, menus and HUD. |

Full-size source art is in `art`. The game loads the compressed copies in `public`.

The game runs in a current Chrome or Edge browser with WebGL 2 enabled. This prototype supports local play and CPU matches. It has no online multiplayer or music yet.
