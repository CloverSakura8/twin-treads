> **Note:** this describes the original 20-level game. The campaign expansion (50 levels, boss variants on 30/40/50, new terrain and enemies, co-op rescue instead of automatic revival, team base upgrades, more personal upgrades, a 5-life cap, Supply Drop, and the controls screen) is summarised in `README.md`; every new number lives in `src/config.js`.

# Twin Treads — Game Summary

Twin Treads is a top-down tank game for one or two players working together, played in the browser. You protect a **core** at the bottom of the arena from waves of enemy tanks coming down from the top. There are 20 levels. After each level every player picks a permanent upgrade, and level 20 ends with a boss fight against the **Juggernaut**.

It is about 1,080 lines of plain JavaScript in 17 files. It has no build step and no dependencies. It draws with Canvas 2D, makes its sound with Web Audio, and reads controllers with the Gamepad API. You open `twin-treads.html` straight from disk.

---

## 1. Game flow

```
lobby ──fire──▶ countdown (3 s) ──▶ playing ──all enemies dead──▶ clear (3 s) ──▶ upgrade pick ──▶ playing (next level)
                                       │  ▲                                              │
                                       ▼  │                                     after level 20
                                     paused                                              ▼
                                       │                                          gameover (win)
                         core destroyed / no tanks left ──▶ gameover (loss) ──fire──▶ lobby
```

- **Lobby.** Press any controller button, or Space / Enter, to take a player slot. Whoever presses first is Player 1. Press fire again to start a 3-second countdown. A second player can still join during the countdown. Esc clears both slots.
- **Playing.** Enemies warp in at the top and head for the core or for the players. The level ends when every enemy has been destroyed, including those waiting in the queue and those still warping in.
- **Clear.** A 3-second banner. The core heals 1 HP and each joined player gets **250 × level** points. You can still drive around and grab pickups during this time.
- **Upgrade.** Each player picks one of three upgrades (see §6). The next level then starts on a new map.
- **Pause.** Start / P / Esc pauses. Start, P or fire resumes. The game also pauses by itself if the browser tab is hidden.
- **Game over.** This happens when the core reaches 0 HP, or when no tank is alive and no player has lives left. Clearing level 20 shows **CAMPAIGN COMPLETE**. The best team score is saved in `localStorage`.

**Drop-in co-op.** A second player can join at any time, even mid-level. They spawn at once with 3 lives and **no upgrades**. If a controller disconnects, another controller or the keyboard can take over that slot.

---

## 2. Controls

| Action | Controller | Keyboard P1 | Keyboard P2 |
|---|---|---|---|
| Move (4 directions) | D-pad or left stick | W A S D | Arrow keys |
| Fire | A, B, X, Y, R1 or R2 | Space | Enter or `/` |
| Pause | Start (or Select) | P / Esc | P / Esc |

`F` toggles fullscreen and `M` mutes. Some details on how input is read:

- **Keyboard.** If you hold more than one direction, the one pressed last wins.
- **D-pad.** A newly pressed direction wins over one already held.
- **Stick.** The dead zone is 0.45. The stick prefers to stay on its current axis until the other axis is clearly stronger (by 0.15), so the tank doesn't jitter between directions.
- **Rumble.** The controller rumbles when your tank dies (strong), when the core is hit (both players), and when armour absorbs a hit (light).

---

## 3. The arena

The play area is **21 × 15 tiles** of 32 px (672 × 480), with a 40 px HUD bar above it. The canvas scales to fit the window and stays sharp on high-DPI screens.

### Tile types

| Tile | Tanks | Shells | Notes |
|---|---|---|---|
| **Brick wall** | Blocked | Stopped, and the wall takes damage | 2 HP. Looks cracked at 1 HP. Either side can shoot it away. |
| **Steel block** | Blocked | Stopped | Can't be destroyed. |
| **Water** | Blocked | Fly over it | |
| **Canopy (trees)** | Pass under | Pass under | Drawn on top of tanks and shells, so it hides them. |
| **Core** | Blocked | Enemy shells damage it; player shells bounce off | Bottom centre, at (10, 14). |

### Fixed layout

- The **core** sits at the bottom centre. **5 brick tiles** around it shield it.
- **Players spawn** either side of the core, at columns 7 and 13 on the bottom row.
- **Enemies spawn** at the top-left, top-centre and top-right corners. The spawn point rotates, starting from a random one.

### Map generation (new map every level)

- Obstacle pieces are placed at random in the **left half and mirrored** to the right, so every map is symmetrical.
- The number of pieces is `15 + min(level, 9)`: 16 on level 1, up to 24 from level 9 on.
- Each piece is 2–5 tiles long and runs either horizontally or vertically. Water and canopy pieces are sometimes 2 tiles thick. The mix is 58% brick, 15% steel, 12% water and 15% canopy.
- Obstacles only go in rows 1–12. The top row stays clear for spawns, and the bottom two rows hold only the core and its bricks.
- **Each map is checked to be fair.** A flood fill from the top centre treats brick as passable, since brick can be shot away. It must reach the P1 spawn, both top corners, and at least 6 cells of row 12. If it doesn't, the map is thrown away and generated again, up to 80 times. After that the game falls back to an empty arena.
- **On level 20,** steel and water in the top 10 rows become brick, so the boss can drive through them.

---

## 4. Player tanks

| Stat | Base value | Changed by |
|---|---|---|
| Drive speed | 100 px/s | +10% per Turbo Tracks |
| Shells in flight | 1 | +1 per Twin Feed, +2 with Rapid Fire |
| Reload delay | 0.28 s | ×0.85 per Autoloader, ×0.45 with Rapid Fire |
| Shell speed | 280 px/s | +20% per Hot Shells, ×1.25 with Rapid Fire |
| Damage | 1 | +1 per Heavy Shells, +1 with Piercing |
| Lives | 3 | Extra Tank pickup, Spare Tank upgrade |

- **One hit kills you**, unless a shield or armour plating absorbs it. Each Plating level absorbs one hit per life and gives a 0.8-second shield afterwards. Plating refills when you respawn.
- After dying you respawn 1.6 s later with a **2.5-second spawn shield**. Rapid Fire and Piercing are lost when you die.
- **Running out of lives isn't final.** If your partner is still alive, you come back with 1 life at the start of the next level.
- **Players can't hurt each other**, and player shells can't hurt the core.
- **Movement is in 4 directions on a loose grid.** On a 90° turn the tank snaps to the nearest 16 px lane, if one is within 14 px, which makes gaps and corners easy to take. Tanks block each other. Tanks spawned on top of each other can only move apart.

---

## 5. Enemies

### Types (base stats on level 1)

| Type | Look | Speed | HP | Shell speed | Rough gap between shots* | Points | First appears |
|---|---|---|---|---|---|---|---|
| **Grunt** | Grey, standard | 52 | 1 | 190 | ~2.1 s | 100 | Level 1 |
| **Scout** | Yellow, pointed hull | 98 | 1 | 210 | ~2.5 s | 150 | Level 1 |
| **Gunner** | Purple, long barrel | 50 | 1 | **330** | **~1.2 s** | 200 | Level 2 |
| **Heavy** | Orange, wide body and barrel | 38 | **3** | 200 | ~2.1 s | 300 | Level 3 |
| **Striker** | Green | 80 | 2 | 280 | ~1.5 s | 400 | Level 11 |
| **Juggernaut** | Large crimson boss | 34 | 100 / 140 | 240 | 1.7 s (1.0 s when enraged) | 5,000 | Level 20 |

\*An enemy can fire again once its reload time is over, but it only fires at a random moment after that. The gap shown is the reload time plus the average wait. Every enemy except the boss can have only **one shell in flight** at a time.

Enemies with more than 1 HP show small white pips for the HP they have left, and flash white when hit.

### How enemies behave

- **35% of enemies are "hunters"** that chase the nearest living player. The rest drive toward the core.
- Every 0.8–3 s, or when stuck for 0.25 s, an enemy picks a new direction at random. Directions toward its target are much more likely. Its current direction is unlikely if that's where it got stuck, turning back is half as likely, and driving into steel, water or the edge is nearly ruled out.
- When stuck against brick, an enemy shoots it 60% of the time, so enemies dig their way through.
- **Enemies don't aim.** They fire in whatever direction they're facing, at random times. They are dangerous because they drive toward you or the core and end up facing you.

### Difficulty by level

| | L1 | L5 | L10 | L15 | L19 |
|---|---|---|---|---|---|
| Enemies in the level | 9 | 15 | 23 | 30 | 30 |
| Most on screen at once (solo / duo) | 3 / 4 | 4 / 5 | 6 / 7 | 8 / 8 | 8 / 8 |
| Gap between spawns | 2.3 s | 2.0 s | 1.6 s | 1.2 s | 0.9 s |
| Extra enemy HP | +0 | +0 | +1 | +2 | +2 |
| Speed | ×1.00 | ×1.08 | ×1.18 | ×1.28 | ×1.30 (cap) |
| How often they fire | ×1.00 | ×1.12 | ×1.27 | ×1.42 | ×1.54 |
| Shell speed | ×1.00 | ×1.06 | ×1.14 | ×1.21 | ×1.27 |

From level 8 every enemy has +1 HP, and from level 15 +2 HP. That makes late Grunts 3-HP tanks and late Heavies 5-HP tanks. By level 16 Scouts are faster than a player with no Turbo Tracks.

**Enemy mix.** Each enemy type gets a weight that changes with the level, and the game picks types in proportion to those weights:

| | Grunt | Scout | Gunner | Heavy | Striker |
|---|---|---|---|---|---|
| Level 1 | 86% | 14% | — | — | — |
| Level 5 | 36% | 25% | 24% | 16% | — |
| Level 10 | 12% | 28% | 31% | 28% | — |
| Level 15 | 7% | 24% | 28% | 27% | 14% |
| Level 19 | 5% | 22% | 27% | 27% | 19% |

**Spawning.** A spinning square marks a spawn point for 0.9 s before the enemy appears. If a tank is standing on the spot, the enemy waits, but it appears anyway after 2 more seconds.

---

## 6. Upgrades (between levels)

After each of levels 1–19, every player is offered **3 random upgrades** they haven't maxed out yet. Up / down browses and fire locks in a choice. Input is ignored for the first 0.8 s so a held fire button doesn't pick by accident. There is a **25-second timer**, and when it runs out the highlighted choice is picked automatically. Shells and pickups on the field are cleared, and any player with 0 lives is given 1.

| Upgrade | Effect | Max |
|---|---|---|
| **Hot Shells** | Shells fly 20% faster | 3 |
| **Autoloader** | Reload is 15% quicker (each level multiplies the delay by 0.85) | 3 |
| **Twin Feed** | One more shell in flight at once | 2 |
| **Heavy Shells** | +1 damage per shell. One level is enough to destroy brick in one shot | 2 |
| **Turbo Tracks** | Drive 10% faster | 3 |
| **Plating** | Absorbs one extra hit per life | 2 |
| **Long Fuse** | Pickup effects last 50% longer | 2 |
| **Core Plating** | Core +1 max HP and +1 HP. **Shared** by both players | 2 |
| **Spare Tank** | +1 life | No real limit |

Not counting Spare Tank, there are 19 upgrade levels in total and exactly 19 upgrade screens. A solo player can max out everything by the boss. Core Plating counts once for the team. If both players pick it when only one level is left, the second pick becomes a Spare Tank.

---

## 7. Pickups

When you destroy an enemy there is a **22% chance it drops a pickup**, as long as fewer than 2 are already on the field. Pickups stay for 12 s and blink during the last 3 s. Either player can grab one by driving over it, which also gives +50 points.

| Pickup | Effect | Drop weight |
|---|---|---|
| **Rapid Fire** | 12 s: +2 shells in flight, much faster reload, faster shells | 3 |
| **Piercing Shells** | 12 s: +1 damage. Shells go through enemies and brick (brick is destroyed at once). Steel still stops them | 2.5 |
| **Shield** | 10 s: cannot be hurt | 2.5 |
| **EMP Blast** | 6 s: every normal enemy stops moving and firing | 2 |
| **Core Repair** | Core +1 HP, and the 5 bricks around the core are rebuilt (not where a tank is standing) | 3 if the core is damaged, else 1 |
| **Extra Tank** | +1 life | 1 |

Long Fuse multiplies the timed effects (Rapid Fire, Piercing, Shield, EMP) by up to ×2.

---

## 8. Core and shells

- **The core** has 3 HP to start (up to 5 with Core Plating). It glows green, then yellow, then red as it takes damage, and pulses faster the lower it gets. After each hit it can't be hurt for 0.8 s, so a burst of shells costs only 1 HP. It heals 1 HP after every cleared level.
- **Shells** move in 6 px steps so fast shells can't skip through walls. **A player shell and an enemy shell that meet destroy each other**, which you can use to block shots aimed at the core.
- **Brick takes damage from both sides.** Enemy shells chip away the bricks around the core just as player shells do.

---

## 9. The boss: Juggernaut (level 20)

The banner reads **"FINAL LEVEL — Destroy the Juggernaut"**.

- **HP:** 60 + 40 per player, so 100 solo and 140 for two players. The HUD shows a boss health bar in place of the enemy counter.
- **Size:** 52 × 52 px, four times the area of a normal tank.
- **It stays in the top 9 rows**, so it never reaches the core and has to shoot at it. It **crushes any brick it drives over**.
- **Movement** is mostly sideways, steering toward the nearest player's column.
- **Firing.** It fires **3 parallel shells** every 1.7 s, and its turret turns separately from its hull. By default it shoots down at the core. It shoots sideways if a player is level with it, and up if a player is directly above it.
- **Rage below half HP.** It turns orange-red, drives 50% faster, and fires every 1.0 s.
- **EMP doesn't stop it.** Only normal enemies freeze.
- **Escorts.** 14 normal enemies come in alongside it. Once those are almost gone (the boss plus at most one other enemy left), **4 more are queued, and this repeats until the boss dies.**
- **Killing it** gives 5,000 points to whoever fired the last shot and destroys every remaining enemy. After the "JUGGERNAUT DESTROYED" banner you get the CAMPAIGN COMPLETE screen.

---

## 10. Scoring

- **Kills:** points by enemy type (table in §5), given to the player who fired the shot.
- **Pickups:** +50 each.
- **Level clear:** 250 × level number to *every* joined player. Clearing all 20 levels is worth 52,500 per player from this alone.
- **Team score** is the two players' scores added together. The best team score is saved between sessions.

---

## 11. Presentation

- **Art.** Everything is drawn in code, with no image files. The background is dark navy. P1 is pink (`#ff4f87`) and P2 is cyan (`#35d6ff`). Each enemy type has its own colour and a slightly different tank shape.
- **Effects.** Particle bursts, expanding rings, screen shake on explosions and core hits, a glowing core, animated water, and tank treads that move as the tank drives. Tanks are drawn slightly behind their true position and catch up each frame, which smooths movement on screen.
- **HUD (top bar).** Each player's lives (squares), score, and active pickup timers. "back next wave" when out of lives, and a warning if a controller disconnects. The centre shows the level, the core HP (hexagons), and a pip for every enemy left (bright = on screen, dim = still to come), or the boss health bar.
- **Sound.** All sounds are made in code (Web Audio oscillators and noise), with no audio files. There are separate sounds for player and enemy shots, wall hits, shells bouncing off, explosions, pickups, joining, the countdown, core hits, EMP and level clear. The browser keeps sound off until the first click or key press.

---

## 12. Things worth knowing

- **EMP doesn't freeze the boss.** The boss's update runs before the EMP check.
- **Long Fuse's text says "Pickups last 50% longer"**, but it only lengthens the effects. Pickups on the ground still disappear after 12 s.
- **A late joiner starts with no upgrades.** Their partner may have several by then.
- **The solo game-over message still says "BOTH TANKS WERE LOST".**
- **`ETYPES.boss.hp = 100` is never used.** Boss HP is always set to 60 + 40 × players.
- **The game slows down below 30 fps** instead of skipping ahead, because each frame's time step is capped at 33 ms.
- **Debug helpers in the browser console:** `__tt()` shows the game state, `__tt.goto(n)` jumps to level n, and `__tt.skip()` clears the current level (no points or pickups for those kills).

---

## 13. Code map

| File | Role |
|---|---|
| `config.js` | Arena size, tile IDs, spawn points, and the tables for enemies, upgrades and pickups |
| `state.js` | All the values that change during a game (global `let`s) |
| `audio.js` | Web Audio tone and noise functions, and the `sfx` table |
| `input.js` | Keyboard and gamepad reading, assigning players to slots, rumble |
| `map.js` | Map generation, the fairness flood fill, tile collision |
| `effects.js` | Particle bursts and rings |
| `tanks.js` | Shared movement, lane snapping on turns, tank-to-tank collision, firing |
| `players.js` | Creating, spawning and killing player tanks |
| `enemies.js` | Creating enemies, scaling them by level, their steering, pickup drops, the enemy mix |
| `boss.js` | Juggernaut movement, aiming, three-shell volleys, crushing brick |
| `bullets.js` | Shell hits against tiles, the core and tanks |
| `pickups.js` | Pickup effects |
| `upgrades.js` | Rolling, choosing and applying upgrades |
| `game.js` | Starting levels, spawning, the per-frame update for each screen, win/loss checks |
| `draw.js` | Canvas setup and drawing the arena, tanks, boss, pickups and shells |
| `screens.js` | HUD, lobby, upgrade, pause and game-over screens, and `render()` |
| `main.js` | The `requestAnimationFrame` loop and the `__tt` debug helpers (must load last) |

All files are plain `<script>` tags that share one global scope and load in the order listed in `twin-treads.html`.
