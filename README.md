# Log Brawl

Double-click **Play Log Brawl.cmd** on Windows. Keep the command window open while playing. Press Ctrl+C there to stop the local server. Use a current Chrome or Edge with WebGL 2 enabled.

Click Sam or IP to choose Player 1. Choose **VS CPU** or **2 Players**. The other fighter goes to Player 2. Each fighter starts with three stocks. Higher damage makes you fly farther. After five minutes, most stocks wins, then lowest damage. Equal scores draw.

| Action | P1 | P2 | Standard gamepad |
|---|---|---|---|
| Move | A / D | Left / Right | Left stick or D-pad |
| Jump or double jump | W | Up | A |
| Fast fall or drop | S | Down | Down |
| Kick (Sam) or slap (IP) | F | J | X |
| Ground dash or aerial recovery | G | K | B |
| Ultimate | H | L | Y |
| Pause | Esc | Esc | Start |

Use the mouse to navigate menus. Gamepads follow connection order. Tap attack for each swing. Drop through the higher logs by holding down. Fall close to either end of the main log to grab it automatically. Move to climb, jump to leap up, or hold down to release. You get one upward special per airtime.

The yellow meter fills when dealing or taking damage. When full, use your ultimate between attacks. Sam launches his opponent after the crowd charges across the stage. IP gets 20 seconds of increased movement speed, damage, launch power, size and knockback resistance, ending early on KO. Both ultimates play directly on the stage with a 1.8-second camera push. The match clock and normal inputs pause during that move. Losing focus pauses the game.

## Development

Use Node 24 and npm. Dependencies live under node_modules and the local npm cache is .npm-cache. Both are inside this project. On a fresh checkout run `npm ci`. No global installs required.

- `npm run dev` starts Vite.
- `npm test` runs deterministic combat tests against src/game.ts.
- `npm run build` type-checks and creates dist for an HTTP server.
- `node smoke.mjs` starts a temporary server, drives installed Chrome through Playwright Core, checks the menus, both on-stage ultimates, pause and rematch, and saves screenshots in .check. The test primes the meters only in its own browser page.

The simulation uses 60 fixed ticks per second. src/view.ts renders illustrated fighter frames on Three.js planes and controls the arena camera. src/motion.ts selects frames from combat state and src/effects.ts draws impacts and trails. src/main.ts handles input, menus, HUD and comic panels. public contains local artwork. concepts/match.png is a visual reference.

This build supports two fighters and one arena. Sam and IP each have 16 illustrated poses, plus a shared nine-frame sheet for the two ultimates. There is no online play or audio in this version.
