# Log Brawl

## Start the game on Windows

1. Open the **Log Brawl** folder in File Explorer.
2. Double-click **Play Log Brawl.cmd**.
3. Leave the command window open while you play. The first launch installs project dependencies and can take a moment.
4. Open the local address printed by Vite in Chrome or Edge. The launcher also asks Vite to open the game automatically.
5. To stop the server, return to the command window and press **Ctrl+C**.

If Windows asks which app should open the `.cmd` file, choose **Windows Command Processor**.

## Play

Choose Sam or IP for Player 1, then select **VS CPU** or **2 Players**.

| Action | Player 1 | Player 2 | Standard gamepad |
|---|---|---|---|
| Move | A / D | Left / Right | Left stick or D-pad |
| Jump or double jump | W | Up | A |
| Fast fall or drop | S | Down | Down |
| Attack | F | J | X |
| Special | G | K | B |
| Ultimate | H | L | Y |
| Pause | Esc | Esc | Start |

Falling close to either end of the main log automatically grabs the ledge. Move to climb, jump to leap up, or hold down to release. A player can use one upward special per airtime.

## Development

This project uses Node.js and npm. From the project folder:

- `npm install` installs dependencies locally.
- `npm run dev` starts the development server.
- `npm test` runs the combat and animation tests.
- `npm run build` type-checks and creates production files in `dist`.

The game runs in a current Chrome or Edge browser with WebGL 2 enabled. This prototype supports local play and CPU matches. It has no online multiplayer or audio yet.
