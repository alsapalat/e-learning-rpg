# Meow I know

A short learning game for children. A cat-eared apprentice explores a village and learns how real things work by building, testing and fixing them. Subjects so far: cooking (1 quest), electricity (4) and forces and motion (4).

**Play:** https://alsapalat.github.io/e-learning-rpg/

## Run it on your computer

The game loads its files over the web, so opening `index.html` directly won't work. From this folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

## Deploy

Every push to `main` checks the quests and deploys to GitHub Pages. One-time setup: **Settings > Pages > Source > GitHub Actions**.

There is no build step and nothing to install.

## What is where

| Folder | Contents |
|---|---|
| `quests/` | The lessons, as JSON. See [docs/QUEST_FORMAT.md](docs/QUEST_FORMAT.md) |
| `assets/` | Sprites, menu art and fonts |
| `js/labs/` | Hands-on puzzles, one file each. `circuit.js` solves real circuits. `forces.js` has sleds, seesaws, ramps and chain machines |
| `js/loader.js` | Loads everything before play starts |
| `js/game.js` | Quest steps, minigames, crafting and rewards |
| `js/tutorial.js` | The three how-to-play pages. The people on page 3 are in `quests/course.json` under `town` |
| `js/engine.js`, `js/shaders.js` | WebGL 2 renderer and HD-2D effects |
| `js/art.js`, `js/world.js` | Scenery painted in code, and the village map |
| `tools/check.js` | Quest checker |

## Privacy

There are no accounts, analytics or outside requests. The nickname and progress are saved only on the player's own device. "Start over" in the settings erases them. If read-aloud is turned on, the browser's own voice is used.

## Credits

Fonts: Pixelify Sans and Alegreya Sans, both under the SIL Open Font License. Licences are in `assets/fonts/`.
