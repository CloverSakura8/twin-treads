# Twin Treads

An original two-player co-op tank defence game that runs in the browser. Two tanks, one core, fifty levels.

**Play it:** https://cloversakura8.github.io/twin-treads/

To play locally, open `twin-treads.html` in Chrome. It needs the `src/` folder next to it, and nothing else: no install, no server.

## How to play

Defend the core at the bottom of the arena against waves of enemy tanks. Clear a level, pick a permanent upgrade, and fight your way through 50 levels. The Juggernaut boss guards levels 20, 30, 40 and 50 (armored, fast and final versions after the first), and only beating it on level 50 wins the campaign. New ground (mud, sandbags, rubble, ice) and new enemies (Guardian, Siege Tank, Repair Tank, Interceptor) come in gradually from level 8 on.

### Joining

1. Pair your controllers with the computer over Bluetooth (or plug them in).
2. With the game window focused, press any button on each controller. The first to press is Player 1, the second is Player 2.
3. Press fire again to start.

Browsers only switch sound on after a click or key press, so click the page once.

### Rescuing your partner

In a two-player game, a tank that loses its last life freezes instead of being knocked out. On the next level it sits somewhere you can drive to: park within the dashed ring for two seconds (movement and firing still work) and your partner comes back with one life and all their upgrades. If you can't get there, they stay frozen and you can try again next level. The game ends only when both tanks are out or the core falls.

### Controls

| | Controller | Keyboard, player 1 | Keyboard, player 2 |
|---|---|---|---|
| Move | D-pad or left stick | W A S D | Arrow keys |
| Fire | A, B, X, Y or right trigger | Space | Enter |
| Pause | Start | P | P |

`F` toggles fullscreen and `M` mutes.

### Changing the controls

Press `C` (or Select / Back / View on a controller) in the lobby or the pause screen. Pick an action with the arrows or D-pad, press Enter or fire, then press the new key or button. Both keyboard layouts and the controller buttons can be changed; a key or button already in use is swapped over. Controller changes apply to every controller, and the left stick always steers. `P`, `Esc`, `M`, `F` and `C` are fixed. Settings are saved in the browser; "Reset to defaults" puts everything back.

### Pickups

Destroyed enemies sometimes drop a pickup: rapid fire, piercing shells, a shield, an EMP that freezes enemies, a core repair, or an extra tank.

### Upgrades

After each level every player chooses one of three permanent upgrades, such as faster shells, quicker reload, heavier shells, armour plating, or extra core health. From level 8 on there are also team upgrades for the base (reinforced walls, an auto-turret, a core shield, maintenance) and more personal ones (better tracks, a pickup magnet, longer spawn shields, field repair, and rescue gear in co-op). When everything is maxed, Supply Drop puts a pickup near the core at the start of the next level.

## Code layout

No build step and no dependencies. Open `twin-treads.html` in Chrome and play. It loads the files in `src/` as plain `<script>` tags, not ES modules, so it works straight from disk with no local server, and controllers work the same way.

| File | What's in it |
|---|---|
| `config.js` | Arena size, tile types, the data tables for enemy types, upgrades and pickups, and every campaign and balance number (boss levels, difficulty caps, terrain, rescue, turret) |
| `state.js` | Every variable that changes during a game |
| `audio.js` | Sound effects, made with Web Audio (no sound files) |
| `input.js` | Keyboard, controllers, joining players, rumble, and the controls screen (saved in localStorage as `twinTreadsControls`) |
| `map.js` | Level generation, tile collision, terrain effects, and finding reachable tiles for rescues and Supply Drops |
| `effects.js` | Particle bursts and rings |
| `tanks.js` | Movement, turning and firing shared by all tanks |
| `players.js` | Player tanks, freezing and rescuing |
| `enemies.js` | Enemy tanks, how they steer, pickup drops, which types spawn each level |
| `boss.js` | The Juggernaut (levels 20, 30, 40, 50) |
| `bullets.js` | Bullet hits against walls, the core and tanks |
| `defense.js` | Team base upgrades during a level: auto-turret, Maintenance, Field Repair |
| `pickups.js` | What each pickup does, Pickup Magnet reach, Supply Drops |
| `upgrades.js` | Choosing upgrades between levels |
| `game.js` | Starting levels, game over, and the per-frame update for each screen |
| `draw.js` | Canvas setup and drawing the arena |
| `screens.js` | HUD, lobby, upgrade, pause and game-over screens, and `render()` |
| `main.js` | Starts the frame loop. Must load last |

Things to know when changing the code:

- All files share one global scope. If two files declare the same top-level name, the second file fails to load. Check the browser console (Cmd+Option+J) if the game shows a blank screen.
- Files run in the order of the `<script>` tags in `twin-treads.html`. Code at the top level of a file can only use things from files above it. Functions can call into any file, because they only run once the game starts.
- A new file needs its own `<script>` tag above `main.js`.
- To share the game, send the whole folder (or zip it). `twin-treads.html` doesn't work on its own anymore.
- In the console, `__tt()` shows the game state, `__tt.goto(n)` jumps to level `n` (1-50), and `__tt.skip()` clears the current level.
