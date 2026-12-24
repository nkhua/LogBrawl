# Log Brawl

A local platform fighter starring six friends, with illustrated 2.5D characters, automatic ledge grabs, and personalized on-stage ultimates.

## Start the game on Windows

1. Make sure Node.js 24 and npm are installed.
2. Open the **Log Brawl** folder in File Explorer.
3. Double-click **Play Log Brawl.cmd**. On a fresh checkout, the launcher installs packages in the project folder using the lockfile.
4. Leave the command window open while you play. Vite opens the game automatically. If it doesn't, open the local address printed in the window using Chrome or Edge.
5. To stop the server, return to the command window and press **Ctrl+C**.

You can also open a terminal in the project folder and run `npm ci`, then `npm run dev`. Use a current browser with WebGL 2 enabled. The game is served locally.

## Play

Choose the **Player 1** or **Opponent / P2** selection slot, then click any fighter card. Each slot is independent, and mirror matches are supported. Choose **VS CPU** or **2 Players** to begin.

A match starts with three stocks and a five-minute timer. Knockouts cost a stock. Accumulated damage increases launch distance. The winner is the last fighter standing, or the fighter with the most stocks and then the lowest damage when time runs out.

| Action | Player 1 | Player 2 | Standard gamepad |
|---|---|---|---|
| Move | A / D | Left / Right | Left stick or D-pad |
| Jump / double jump | W | Up | A |
| Fast fall / drop through platform | S | Down | Down |
| Attack | F | J | X |
| Heavy attack | S + F | Down + J | Down + X |
| Dash special / aerial recovery | G | K | B |
| Firewall (Nathan, grounded) | S + G | Down + K | Down + B |
| Ultimate | H | L | Y |
| Taunt | T | O | LB |
| Pause | Esc | Esc | Start |

Falling near either end of the main log grabs its ledge automatically. Move to climb, jump to leap up, or hold down to release. Each player has one upward special per airtime. Use the mouse to navigate the menus. Controllers follow connection order.

## Fighter roster

| Fighter | Fighting style | Ultimate |
|---|---|---|
| Sam | Long-range kicks and shoulder charges | **Sorry, I'm Busy** – a crowd of admirers launches the opponent after Sam rejects them. |
| IP | Heavy swimmer with a freestyle dash | **Cookie Monster** – 20 gameplay seconds of increased size, speed, power and resistance. |
| Nathan | Fast punches, laptop heavy attack, drone recovery and temporary Firewall | **Valedictorian Speech** – delivers a graduation speech from a podium, putting every other active fighter to sleep for 4 gameplay seconds regardless of distance. Each fighter nods off, slumps, breathes while asleep, and wakes as the stun expires. Hits deal damage during sleep and accumulated knockback is released at the end. Nathan's meter cannot refill while the speech stun is active. |
| Owen | Muscular nurse with hard palm strikes and tackle | **Glute Overload** – squats with a barbell until he expands, then randomly bounces across the arena for 8 gameplay seconds, launching opponents on contact. |
| Jovin | Football projectiles and quick tackle | **Male Best Friend** – a girl chats with him, walks off with his opponent and launches them for damage. |
| Ethan | Lifeguard float strikes and exaggerated purple sweatpants | **7 Hours in Bed** – a short fully clothed comedy scene ends with the girl slapping him, then damaging and stunning the opponent for 3 gameplay seconds. |

Deal and take damage to fill the ultimate meter. Trigger it when full and available. Normal match time pauses during the short battlefield cinematics, and temporary effects begin afterward. Owen's bounces are automatic. Nathan's speech and Ethan's slap prevent movement and attacks until their stuns expire.

## Development

All npm dependencies and the local cache are stored inside the project. On a fresh checkout run `npm ci`.

- `npm run dev` starts the development server.
- `npm test` runs deterministic combat, roster, ultimate and animation tests.
- `npm run build` type-checks and creates the production files in `dist`.
- `node smoke.mjs` drives installed Chrome with Playwright, checks roster selection, all six ultimates, rematch and controls, and saves gameplay screenshots to `.check`. The test primes ultimate meters only in that temporary test page.

The simulation uses fixed 60 Hz ticks. `src/game.ts` contains roster data and combat rules. `src/view.ts` renders illustrated sprites with the Three.js arena camera. `src/atlas-data.ts` stores the new sprite crop coordinates. `src/motion.ts` selects poses and `src/effects.ts` draws hit and ultimate effects.

The current game supports six selectable fighters, one arena, local two-player matches and CPU opponents. Online multiplayer and audio are not included.
