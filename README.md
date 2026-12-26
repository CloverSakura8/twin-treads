# Twin Treads and Twin Tanks

Two original tank games for one or two players on the same computer, with controllers or the keyboard.

**Play them:** https://cloversakura8.github.io/twin-treads/

| | |
|---|---|
| **[Twin Treads](TWIN_TREADS.md)** | The original. One screen, your base at the bottom, theirs at the top. |
| **[Twin Tanks](TWIN_TANKS.md)** | A big map to explore, several enemy bases, and AI tanks to command. |

Each name links to a full guide: how to play, the controls, everything in the workshop, and how the code is laid out.

On the home screen, choose with left and right and press A (or Enter), or click. To switch games, choose Change game in the pause menu, or press `Esc` on a game's start screen.

To play without the internet, download the whole repository and open `index.html` in Chrome. There's nothing to install and no server to run.

## How it's organised

| | |
|---|---|
| `index.html` | The home screen |
| `twin-treads.html`, `src/twin-treads/` | Twin Treads |
| `twin-tanks.html`, `src/twin-tanks/` | Twin Tanks, which started as a copy of Twin Treads |
| `pictures/` | The pictures on the home screen |

The two games share no code, so changing one never affects the other. Each keeps its own saved game, best score and controls in the browser. The first time you open Twin Tanks, it starts with any controls you've changed in Twin Treads.

`GAME_SUMMARY.md` describes the very first, 20-level version of Twin Treads.
