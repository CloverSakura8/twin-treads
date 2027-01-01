# Twin Tanks

An original two-player co-op tank defence game that runs in the browser. Two tanks, one base to defend, and a big map to explore and take, over fifty levels.

**Play it:** https://cloversakura8.github.io/twin-treads/twin-tanks.html, or pick it on the [home screen](https://cloversakura8.github.io/twin-treads/).

To play locally, open `twin-tanks.html` in Chrome. It needs the `src/` folder next to it, and nothing else: no install, no server.

## How to play

Your base is in the middle of the map and the enemy has several round the edges: two on level 1, up to six later on. Win a level by **destroying every enemy base**, or by running them out of tanks. Lose your core, or every tank you have, and the game is over. Between levels, spend what you've earned in the workshop. On levels 20, 30, 40 and 50 the Juggernaut marches on your base, and destroying it wins the level (it comes back armoured, fast and final after the first). New enemies (Repair Tank, Guardian, Siege Tank, Interceptor) come in gradually from level 7 on. The map grows as you go, from 49 by 37 tiles to 73 by 53.

### Exploring

The map starts dark and fills in as you drive. The small map in the corner shows what you've found, and pausing shows a bigger one. Arrows at the edge of the screen point to things worth knowing about. With two players, you share one screen while you're close together. As you drive apart it zooms out a little, then splits along a line between you, so each half is always on the side you're really on.

- **Captured tanks**: park next to one for a moment to free it. It fights for you for the rest of the level.
- **Neutral turrets**: sit next to one to take it. Enemies can take it back, and so can you.
- **Ruins and vaults**: cash, research and pickups are hidden inside. Vaults are steel with one brick door. There's loot inside the enemy bases too.
- **Warp gates**: a destroyed base leaves one behind. Drive onto it to jump home, and onto the one at home to jump back to the front.
- **Roads** are a little quicker, and join the bases together.

### Difficult ground

| Ground | From level | What it does |
|---|---|---|
| Mud | 2 | Slows you to about half speed |
| Ice | 3 | You slide on for a moment before a turn or a stop takes |
| Mines | 4 | Cost a hit if you drive over one. Shoot them to clear them, or lure enemies in: they work on everyone. Chassis 2 makes you immune |
| Sandbags | 5 | Block the way until something shoots them |
| Rubble | 7 | Slows you a little. Shot-out walls sometimes leave it behind |

Mud and ice lie across the roads too. A better engine helps with both.

### AI tanks and their orders

Freed tanks, the AI Friend from the workshop and backup from a box all take orders. The orders button steps through them:

| Order | What they do |
|---|---|
| Guard the base | Circle your base and go for anything that comes near |
| Follow me | Stay with whoever pressed the button |
| Explore | Uncover the map and collect what they find |
| Attack their bases | Go for the nearest enemy base you've found |

### Joining

1. Pair your controllers with the computer over Bluetooth (or plug them in).
2. With the game window focused, press any button on each controller. The first to press is Player 1, the second is Player 2.
3. Press fire again to start.

Browsers only switch sound on after a click or key press, so click the page once.

### Controls

| | Controller | Keyboard, player 1 | Keyboard, player 2 |
|---|---|---|---|
| Move | D-pad or left stick | W A S D | Arrow keys |
| Fire | A, X or right trigger | Space | Enter |
| Bomb: put down, then set off | B | B | , (comma) |
| Use special kit | Left trigger (LT / ZL) | E | Right Shift |
| Switch kit | Left bumper (LB / L) | Q | . (full stop) |
| Orders for AI tanks | Y | R | ; (semicolon) |
| Pause | Start | P | P |

A, B and Y go by what's printed on the button, on Xbox and Nintendo controllers alike. `F` toggles fullscreen. `M` steps through music and sound, sound only, and silent.

Pausing works during a level and in the workshop. The pause menu lets you resume, restart the game from level 1, change the controls, quit to the start screen, or change game; anything that would lose your run asks you to press twice. `Esc` on the start screen also goes back to the home screen.

Press `C` (or Select / Back / View on a controller) in the lobby, or choose Controls in the pause menu, to change the controls. Pick an action with the arrows or D-pad, press Enter or fire, then press the new key or button. A key or button already in use is swapped over. Controller changes apply to every controller, and the left stick always steers. `P`, `Esc`, `M`, `F` and `C` are fixed. Settings are saved in the browser; "Reset to defaults" puts everything back.

### Saving

The game saves by itself every time you reach the workshop, and after everything you buy. Next time, join as usual and choose **Continue**, and you're back in the workshop before the level you'd reached. If you leave in the middle of a level, you start that level again.

- If you lose, the save stays. You can have another go at that level with a full core, one more tank each and half the cash you'd earned, against fewer enemies. The enemy also gives back up to two of its extra upgrades.
- **New game** leaves your save alone until the new run has cleared level 1.
- If only one of you carries on, the other's tank is kept, and they get it back when they join. The first to press a button is Player 1.
- There's one save for each game. It lives in the browser, so another computer has its own, and clearing the browser's data for the site deletes it.

### Bombs

Everyone has a bomb from the start. Press the bomb button to put it down, drive away, and press it again. The ring shows how far the blast reaches. It destroys tanks and brick and hurts enemy bases, and it hurts you, your partner and your AI tanks too. Enemy shells set it off early, and bombs close together go off together. It recharges a few seconds after it blows.

### The enemy

- **Their strength is numbers.** Every few seconds a **pack** of light tanks closes in on one of you, from two sides at once from level 4 and three from level 10. Most are easy to destroy and poor shots. They come out of their bases' stock, so each base you destroy means fewer of them. Packs are after you, not your core.
- About **one tank in ten is really strong**: bigger, with a gold frame, much more health, and rapid fire from level 2. Some carry research or a pickup.
- Each base is a walled yard with gates, turrets, some loot and a headquarters in the middle. Destroy the headquarters and that base stops building tanks. Each has a limited number of tanks to build.
- Every tank has a job. **Guards** protect their base, with more joining in when you come close. **Hunters** come after you. **Patrols** tour the map and give chase when they see you. **Collectors** fetch pickups and boxes. **Repair Tanks** heal others and rebuild their base's walls and turrets.
- **Raids** set off for your core every so often, with a warning that says which direction they're coming from. Raiders flash on the map. In between, you're free to explore.
- From level 3, raids come as **squads**. They form up outside their base, then march behind their toughest tank, which has extra health and, from level 7, a shield. A Repair Tank (from level 5) heals them on the way, and a Siege Tank (from level 8) hangs back and shells your core from further off than the rest. If you get close, some of them turn on you. From level 12 with two players (20 on your own), every other raid is two squads at once from different sides.
- **They upgrade too.** Supply trucks drive from base to base, and each one that arrives makes that base's tanks tougher, faster and quicker to fire (count the chevrons). Collectors race you for every pickup and keep what they grab, rapid fire included. Collectors who get home with your cash or research do the same. Stop a truck and its cash and research are yours. The enemy also buys one upgrade after every level, and the workshop shows you which.
- **They keep pace with you.** From level 3, if you win a level without losing a tank or taking a hit on your core, they buy two upgrades instead of one. The extra one is never armour: it makes them quicker, sharper or more numerous, not slower to kill. If you lose the game, they give back the last two extras, so your next try at that level is a bit easier.
- They find real routes, and shoot when something is in their sights. Tanks under trees are hard to spot. Early levels are slower and make more mistakes; later ones dodge shells and back away from bombs.
- Your base starts with two free gun towers, theirs with one turret each, then two from level 6, three from 16 and four from 28.
- After a hit, your core can't be hurt again for a few seconds, so there's time to get home.

### Aces

From level 6, every level except boss levels has one named rival with some of your own weapons. An ace drives in about 20 seconds after the start and comes straight for the nearest player. It has a name, a health bar and a star on the map. Aces start with one weapon, get a second from level 12 and a third from level 25.

| Weapon | How to deal with it |
|---|---|
| Homing rockets | They fly straight on once they're close, so swerve sideways. You can also shoot them down |
| Spread shot | Don't stand in line with it. Keep moving |
| Shockwave | A ring shows how far it will reach, and it can't move or shoot while it builds up. Get out, or use the time to hit it |

Beating one pays cash and two research, and drops three pickups. If you win the level first, it gets away and comes back on the next one.

### Boxes

A box parachutes down somewhere near you every few seconds, with its symbol showing. Whichever side reaches it first gets it.

| Box | If you get it | If they get it |
|---|---|---|
| Freeze | Every enemy is frozen for 5 s | You're frozen for 3.5 s. Mash fire to break out sooner; the ice also takes one hit for you |
| Air raid | Bombs on the tanks and the base nearest you | Bombs on you and your walls. Get off the targets |
| Giant | You drive through walls and shrug off three hits | One of them does |
| Backup | An AI tank joins you for the level | Three more enemy tanks |
| Steel walls | Your base walls can't be broken for 15 s | Theirs can't |
| Cash | Into the pot | They take some of yours. Destroy that tank to get it back |
| Overdrive | Faster driving and firing for 9 s | The same for them |

### Cash and research

Both go into one pot that the two players share.

- **Cash** is your normal points: every point you score is also a point of cash. Spending it never lowers your score. Kills close together build a **combo** that pays more than twice as much.
- **Research** comes from clearing a level (+1), keeping the core untouched all level (+1), each enemy base destroyed (+1), beating a boss (+5), and picking up the green flask chips that powered-up enemies drop (+1 each). Chips that enemies dropped are collected for you when you clear a level; what's hidden on the map stays there.

### The workshop

After every level each player gets a cursor on the same screen. **Research unlocks an item for good, then cash buys and upgrades it.** You can't have everything at once:

- **Chassis first.** Every gun, and every rank of Armour after the first, needs a chassis that can carry it. A small chassis symbol with a number shows which one.
- **Weight slows you down.** Armour most of all, then the chassis and the guns. Turbo Engine is how you win the speed back. The panel shows your speed now and what it would become.

Every tank can take one hit before it's destroyed, even without Armour. Move down to Ready when you're done; once one player is ready the other has 45 seconds.

| Firepower (each player's own) | |
|---|---|
| Chassis | Comes first: each rank can carry bigger guns and armour. From rank 2, mines can't hurt you |
| Rapid Cannon | Quicker reload, faster shells, up to four in the air |
| Blast Shells | More damage, then shells explode |
| Spread Shot | Three, five, then seven shells at once |
| Homing Rockets | Launch by themselves and chase enemies over walls |
| Lightning Rounds | Each hit jumps to more enemies |

| Speed and survival | |
|---|---|
| Turbo Engine | Speed and grip, then drive straight through brick |
| Armour | Up to four extra hits, which grow back |
| Magnet | Pickups fly to you, and pickups and boxes last longer |
| Spare Tank | One more life, up to five |
| Box Delivery (shared) | Boxes just for you land by your base every level |
| Defroster (shared) | Free a frozen partner on the spot with the kit button |

| Home base (shared) | |
|---|---|
| Core Armour | More core health, and the first hits are blocked |
| Fortress Walls | Tougher walls that rebuild themselves, then turn to steel when it matters |
| Gun Towers | Two are free; up to four, then twin barrels |
| Cryo Tower | Slows every enemy near your base |
| Tesla Coil | Zaps enemies through walls |
| AI Friend | An AI tank of your own every level, better with each rank |

| Special kit (each player's own, refills every level) | |
|---|---|
| Remote Bombs | A bigger blast, a quicker recharge, then fire in four directions |
| Decoy Tank | Lures enemies in, then blows up |
| Shockwave | Blasts everything around you, enemy shells included |
| Sentry Turret | Put it down anywhere. Face it and use it again to pick it up |
| Airstrike | Bombs the whole lane in front of you |
| Sell Research | Swap spare research for cash |

### Pickups

Destroyed enemies sometimes drop rapid fire (8 seconds of it), piercing shells, a shield, a core repair or an extra tank. Enemies race you for these too, and keep what they grab until you destroy them, when it drops again. The symbol over a tank shows what it has.

### Twists

Every third level has one, named on the workshop screen beforehand: Gold Rush (kills pay double), Box Bonanza (twice the boxes), Night Raid (lights out), Wrecking Day (one shell flattens any brick), Turbo (every tank 30% faster) and Deep Freeze (ice everywhere).

### Rescuing your partner

In a two-player game, a tank that loses its last life freezes instead of being knocked out. With a **Defroster**, whoever is still driving presses the kit button and their partner is back at once. Without one, the frozen tank sits somewhere you can drive to on the next level: park within the dashed ring for two seconds and your partner comes back with one life and all their upgrades. Clearing a level also repairs the core, and brings anyone with fewer than three tanks back up by two, to three at most. The game ends only when both tanks are out or the core falls.

## Code layout

No build step and no dependencies. Open `twin-tanks.html` in Chrome and play. It loads the files in `src/twin-tanks/` as plain `<script>` tags, not ES modules, so it works straight from disk with no local server, and controllers work the same way.

| File | What's in it |
|---|---|
| `config.js` | Screen and world size, tile types, the data tables for enemy types, technologies, kit, towers and pickups, and every campaign, price and balance number |
| `state.js` | Every variable that changes during a game |
| `audio.js` | Sound effects, made with Web Audio (no sound files) |
| `music.js` | The soundtrack, a small step sequencer |
| `input.js` | Keyboard, controllers, joining players, rumble, and the controls screen (saved in localStorage as `twinTanksControls`) |
| `world.js` | Building the world: size, enemy bases, roads, ruins, lakes. Also tile collision, terrain effects, and finding reachable tiles |
| `explore.js` | Lighting up the map, and what there is to find: loot, captured tanks, neutral turrets, warp gates |
| `camera.js` | What each view shows, and when the screen splits |
| `overlay.js` | The map, arrows, combo meter and banners |
| `nav.js` | Finding the way: distance fields any number of tanks can follow |
| `effects.js` | Particle bursts and rings |
| `economy.js` | Earning cash and research, and the numbers that float up |
| `tanks.js` | Movement, turning and firing shared by all tanks |
| `players.js` | Player tanks, freezing and rescuing |
| `enemies.js` | Enemy tanks, pickup drops, which types spawn each level |
| `foeai.js` | How enemies think: jobs, raids, routes, aiming, dodging |
| `squads.js` | Raids that form up, march and fight as a team |
| `aces.js` | The named rivals: when they come, how they fight, what they pay |
| `packs.js` | The crowds that come for you, and the one strong tank in ten |
| `mines.js` | Minefields |
| `bonuses.js` | Enemies taking pickups, which tanks are strong ones, what they drop, enemy shields, explosions |
| `enemybase.js` | The enemy bases, supply trucks, and what the enemy buys between levels |
| `boxes.js` | The boxes either side can take, and what they do |
| `fun.js` | Combos, twists, scorch marks, hit-stop and slow motion |
| `boss.js` | The Juggernaut (levels 20, 30, 40, 50) |
| `bullets.js` | Bullet hits against walls, the core and tanks |
| `defense.js` | Walls that rebuild and armour that grows back |
| `towers.js` | Gun towers, tesla coil, cryo tower, sentries, and enemy turrets and neutral ones |
| `kits.js` | The special kit: decoy, shockwave, sentry, airstrike |
| `powers.js` | Spread shot, blast shells, lightning, rockets, magnet, shockwave, box delivery |
| `bombs.js` | Remote bombs |
| `ally.js` | Your AI tanks: orders, choosing targets, exploring |
| `pickups.js` | What each pickup does |
| `upgrades.js` | The workshop's rules: unlocking, prices, buying, cursors, Ready |
| `save.js` | Saving progress and carrying on (saved in localStorage as `twinTanksSave`) |
| `game.js` | Starting levels, game over, and the per-frame update for each screen |
| `icons.js` | The small icons for every technology |
| `draw.js` | Canvas setup and drawing the world |
| `workshop.js` | Drawing the workshop |
| `pause.js` | The pause menu: resume, restart, controls, quit, change game |
| `screens.js` | HUD, lobby, controls, pause and game-over screens, and `render()` |
| `main.js` | Starts the frame loop. Must load last |

Things to know when changing the code:

- All files share one global scope. If two files declare the same top-level name, the second file fails to load. Check the browser console (Cmd+Option+J) if the game shows a blank screen.
- Files run in the order of the `<script>` tags in `twin-tanks.html`. Code at the top level of a file can only use things from files above it. Functions can call into any file, because they only run once the game starts.
- A new file needs its own `<script>` tag above `main.js`.
- To share the game, send the whole folder (or zip it). `twin-tanks.html` doesn't work on its own anymore.
- In the console, `__tt()` shows the game state, `__tt.goto(n)` jumps to level `n` (1-50), `__tt.skip()` clears the current level, `__tt.give(cash, research)` tops up the pot, and `__tt.box('freeze')` drops a box.
