# Twin Treads

An original two-player co-op tank defence game that runs in the browser. Two tanks, one core, fifty levels.

**Play it:** https://cloversakura8.github.io/twin-treads/twin-treads.html, or pick it on the [home screen](https://cloversakura8.github.io/twin-treads/).

To play locally, open `twin-treads.html` in Chrome. It needs the `src/` folder next to it, and nothing else: no install, no server.

## How to play

Your core is at the bottom of the arena, the enemy base is at the top. Win a level by **destroying the enemy base**, or by destroying every tank it sends. Lose the core, or every tank you have, and the game is over. Between levels, spend what you've earned in the workshop. The Juggernaut boss takes the place of the enemy base on levels 20, 30, 40 and 50 (armored, fast and final versions after the first), and only beating it on level 50 wins the campaign. New ground (mud, sandbags, rubble, ice) and new enemies (Guardian, Siege Tank, Repair Tank, Interceptor) come in gradually from level 8 on.

### Joining

1. Pair your controllers with the computer over Bluetooth (or plug them in).
2. With the game window focused, press any button on each controller. The first to press is Player 1, the second is Player 2.
3. Press fire again to start.

Browsers only switch sound on after a click or key press, so click the page once.

### Controls

| | Controller | Keyboard, player 1 | Keyboard, player 2 |
|---|---|---|---|
| Move | D-pad or left stick | W A S D | Arrow keys |
| Fire | A, X, Y or right trigger | Space | Enter |
| Bomb: put down, then set off | B | B | , (comma) |
| Use special kit | Left trigger (LT / ZL) | E | Right Shift |
| Switch kit | Left bumper (LB / L) | Q | . (full stop) |
| Pause | Start | P | P |

A and B go by what's printed on the button, on Xbox and Nintendo controllers alike. `F` toggles fullscreen. `M` steps through music and sound, sound only, and silent.

Pausing works during a level and in the workshop. The pause menu lets you resume, restart the game from level 1, change the controls, quit to the start screen, or change game; anything that would lose your run asks you to press twice. `Esc` on the start screen also goes back to the home screen.

Press `C` (or Select / Back / View on a controller) in the lobby, or choose Controls in the pause menu, to change the controls. Pick an action with the arrows or D-pad, press Enter or fire, then press the new key or button. A key or button already in use is swapped over. Controller changes apply to every controller, and the left stick always steers. `P`, `Esc`, `M`, `F` and `C` are fixed. Settings are saved in the browser; "Reset to defaults" puts everything back.

### Saving

The game saves by itself every time you reach the workshop, and after everything you buy. Next time, join as usual and choose **Continue**, and you're back in the workshop before the level you'd reached. If you leave in the middle of a level, you start that level again.

- If you lose, the save stays. You can have another go at that level, with a full core and at least three tanks each.
- **New game** leaves your save alone until the new run has cleared level 1.
- If only one of you carries on, the other's tank is kept, and they get it back when they join. The first to press a button is Player 1.
- There's one save for each game. It lives in the browser, so another computer has its own, and clearing the browser's data for the site deletes it.

### Bombs

Everyone has a bomb from the start. Press the bomb button to put it down, drive away, and press it again. The ring shows how far the blast reaches. It destroys tanks and brick and hurts the enemy base, and it hurts you, your partner and your AI friend too. Enemy shells set it off early, and bombs close together go off together. It recharges a few seconds after it blows.

### The enemy

- Their base sits behind its own red brick wall. Break in and shoot it until its health bar runs out: the level is won and every enemy left blows up with it. That pays a bonus, but nothing for the tanks you skipped.
- Every enemy tank has a job, and the jobs change as the fight does. **Guards** patrol the base and go for anyone who comes near, with more of them when you push up or hit it. **Attackers** take different routes to your core. **Hunters** come after you. **Racers** go for the box.
- They find real routes, and shoot when something is in their sights. Tanks under trees are hard to spot. Early levels are slower and make more mistakes; later ones dodge shells and back away from bombs.
- Each base starts with one free gun turret. Theirs grows to two on level 7, three on level 16 and four on level 28.

### Boxes

A box parachutes into the middle every few seconds, with its symbol showing. Whichever side reaches it first gets it.

| Box | If you get it | If they get it |
|---|---|---|
| Freeze | Every enemy is frozen for 5 s | You're frozen for 3.5 s. Mash fire to break out sooner; the ice also takes one hit for you |
| Air raid | Bombs on the enemies and their base | Bombs on you and your walls. Get off the targets |
| Giant | You drive through walls and shrug off three hits | One of them does |
| Backup | An AI tank joins you for the level | Two more enemy tanks |
| Steel walls | Your base walls can't be broken for 15 s | Theirs can't |
| Cash | Into the pot | They take some of yours. Destroy that tank to get it back |
| Overdrive | Faster driving and firing for 9 s | The same for them |

### Cash and research

Both go into one pot that the two players share.

- **Cash** is your normal points: every point you score is also a point of cash. Spending it never lowers your score. Kills close together build a **combo** that pays up to three times as much.
- **Research** comes from clearing a level (+1), keeping the core untouched all level (+1), taking the enemy base (+1), beating a boss (+5), and picking up the green flask chips that powered-up enemies drop (+1 each). Chips still on the field when you clear a level are collected for you.

### The workshop

After every level each player gets a cursor on the same screen. **Research unlocks an item for good, then cash buys and upgrades it.** There are no trade-offs: everything makes you stronger, and the enemies get tougher to match. Move down to Ready when you're done; once one player is ready the other has 45 seconds.

| Firepower (each player's own) | |
|---|---|
| Rapid Cannon | Quicker reload, faster shells, up to four in the air |
| Blast Shells | More damage, then shells explode |
| Spread Shot | Three, five, then seven shells at once |
| Homing Rockets | Launch by themselves and chase enemies over walls |
| Lightning Rounds | Each hit jumps to more enemies |
| Turbo Tracks | Speed and grip, then drive straight through brick |

| Survival | |
|---|---|
| Armour | Up to four extra hits, which grow back |
| Magnet | Pickups fly to you, and pickups and boxes last longer |
| Spare Tank | One more life, up to five |
| Box Delivery (shared) | Boxes just for you land by your base every level |
| Defroster (shared) | Free a frozen partner on the spot with the kit button |

| Home base (shared) | |
|---|---|
| Core Armour | More core health, and the first hits are blocked |
| Fortress Walls | Tougher walls that rebuild themselves, then turn to steel when it matters |
| Gun Towers | The first is free; up to four, then twin barrels |
| Cryo Tower | Slows every enemy near your base |
| Tesla Coil | Zaps enemies through walls |
| AI Friend | A third tank that guards your base by itself |

| Special kit (each player's own, refills every level) | |
|---|---|
| Remote Bombs | A bigger blast, a quicker recharge, then fire in four directions |
| Decoy Tank | Lures enemies in, then blows up |
| Shockwave | Blasts everything around you, enemy shells included |
| Sentry Turret | Put it down anywhere. Face it and use it again to pick it up |
| Airstrike | Bombs the whole lane in front of you |
| Sell Research | Swap spare research for cash |

### Pickups

Destroyed enemies sometimes drop rapid fire, piercing shells, a shield, a core repair or an extra tank. Enemies race you for these too, and keep what they grab until you destroy them, when it drops again. The symbol over a tank shows what it has. From level 2 some arrive already powered up, carrying a research chip.

### Twists

Every third level has one, named on the workshop screen beforehand: Gold Rush (kills pay double), Box Bonanza (twice the boxes), Night Raid (lights out), Wrecking Day (one shell flattens any brick), Turbo (every tank 30% faster) and Deep Freeze (ice everywhere).

### Rescuing your partner

In a two-player game, a tank that loses its last life freezes instead of being knocked out. With a **Defroster**, whoever is still driving presses the kit button and their partner is back at once. Without one, the frozen tank sits somewhere you can drive to on the next level: park within the dashed ring for two seconds and your partner comes back with one life and all their upgrades. The game ends only when both tanks are out or the core falls.

## Code layout

No build step and no dependencies. Open `twin-treads.html` in Chrome and play. It loads the files in `src/twin-treads/` as plain `<script>` tags, not ES modules, so it works straight from disk with no local server, and controllers work the same way.

| File | What's in it |
|---|---|
| `config.js` | Arena size, tile types, the data tables for enemy types, technologies, kit, towers and pickups, and every campaign, price and balance number |
| `state.js` | Every variable that changes during a game |
| `audio.js` | Sound effects, made with Web Audio (no sound files) |
| `music.js` | The soundtrack, a small step sequencer |
| `input.js` | Keyboard, controllers, joining players, rumble, and the controls screen (saved in localStorage as `twinTreadsControls`) |
| `map.js` | Level generation, tile collision, terrain effects, and finding reachable tiles for rescues and Supply Drops |
| `nav.js` | Finding the way: distance fields any number of tanks can follow |
| `effects.js` | Particle bursts and rings |
| `economy.js` | Earning cash and research, and the numbers that float up |
| `tanks.js` | Movement, turning and firing shared by all tanks |
| `players.js` | Player tanks, freezing and rescuing |
| `enemies.js` | Enemy tanks, pickup drops, which types spawn each level |
| `foeai.js` | How enemies think: jobs, routes, aiming, dodging |
| `bonuses.js` | Enemies taking pickups, powered-up arrivals, what they drop, enemy shields, explosions |
| `enemybase.js` | The enemy base: health, alarm, and winning the level when it falls |
| `boxes.js` | The boxes either side can take, and what they do |
| `fun.js` | Combos, twists, scorch marks, hit-stop and slow motion |
| `boss.js` | The Juggernaut (levels 20, 30, 40, 50) |
| `bullets.js` | Bullet hits against walls, the core and tanks |
| `defense.js` | Walls that rebuild and armour that grows back |
| `towers.js` | Gun towers, tesla coil, cryo tower, sentries, and the enemy base's turrets |
| `kits.js` | The special kit: decoy, shockwave, sentry, airstrike |
| `powers.js` | Spread shot, blast shells, lightning, rockets, magnet, shockwave, box delivery |
| `bombs.js` | Remote bombs |
| `ally.js` | The AI friend: choosing targets, finding its way, dodging |
| `pickups.js` | What each pickup does, Pickup Magnet reach, Supply Drops |
| `upgrades.js` | The workshop's rules: unlocking, prices, buying, cursors, Ready |
| `save.js` | Saving progress and carrying on (saved in localStorage as `twinTreadsSave`) |
| `game.js` | Starting levels, game over, and the per-frame update for each screen |
| `icons.js` | The small icons for every technology |
| `draw.js` | Canvas setup and drawing the arena |
| `workshop.js` | Drawing the workshop |
| `pause.js` | The pause menu: resume, restart, controls, quit, change game |
| `screens.js` | HUD, lobby, controls, pause and game-over screens, and `render()` |
| `main.js` | Starts the frame loop. Must load last |

Things to know when changing the code:

- All files share one global scope. If two files declare the same top-level name, the second file fails to load. Check the browser console (Cmd+Option+J) if the game shows a blank screen.
- Files run in the order of the `<script>` tags in `twin-treads.html`. Code at the top level of a file can only use things from files above it. Functions can call into any file, because they only run once the game starts.
- A new file needs its own `<script>` tag above `main.js`.
- To share the game, send the whole folder (or zip it). `twin-treads.html` doesn't work on its own anymore.
- In the console, `__tt()` shows the game state, `__tt.goto(n)` jumps to level `n` (1-50), `__tt.skip()` clears the current level, `__tt.give(cash, research)` tops up the pot, and `__tt.box('freeze')` drops a box.
