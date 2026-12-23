# Quest format

Each quest is one JSON file in `quests/`. The engine knows step types, not lessons, so a new quest needs no engine code.

## Add a quest

1. Copy `quests/cup-noodles.json` to `quests/your-quest.json` and give it a new `id`.
2. Add `"your-quest.json"` to `quests/index.json`. Order matters: a quest must come after the ones it requires.
3. To make it follow another quest, set `"requires": ["cup-noodles"]`. A Start button appears once that quest is done.
4. In `quests/course.json`, remove the matching `soon` teaser.
5. Run `node tools/check.js`. It finds missing pictures, unknown people and recipes the player could never make.

The game runs the same check when it loads and skips a broken quest, with the reason in the browser console.

## Top-level fields

| Field | Meaning |
|---|---|
| `id`, `title`, `summary` | Name and the recap line in the quest book |
| `requires` | Quest ids that must be finished first |
| `home`, `after` | Season and time of day before and after. `after` also has `fade` and `text` |
| `items` | Item id and display name. Each id needs a picture named `i_<id>` in `assets/sprites.json` |
| `cast` | People: `name`, `x`, `z`, `dir`, `stand`, `idle`. Optional: `sprite` to reuse a look, `wander` as `[from x, to x]` to stroll |
| `secret` | Optional bonus item: one `clues` riddle per choice. One is picked at random per run |
| `recipes` | `grid` of 9 items, read left to right, top to bottom. `hide` shows "?", `bonus` is the square for the secret item |
| `stamps`, `stars` | Skills learned, and performance stars. The star id `secret` is awarded automatically |
| `steps` | The quest itself, in order |

Text can use `{name}`, `{clue}` and `{secret}`. Put key words in stars, `*like this*`, to highlight them. One or two per line works best. Number pairs are `[Relaxed, Speedy]`.

## Step types

| Type | What happens | Main fields |
|---|---|---|
| `talk` | Conversation | `who`, `lines`, optional `remind` |
| `explore` | Generated map with items to find | `gather`, optional `guard` with riddles, `seasons`, `notYet` |
| `catch` | Catch good things, dodge bad ones | `at`, `good`, `bad`, `tool`, `need`, `give`, `speed`, `every`, `badShare` |
| `craft` | 3x3 grid | `recipes` |
| `cook` | Tap jobs and timed pots at once | `jobs`: `tap` or `timer`, with `in`, `out`, `secs`, `green` |
| `wait` | Count down by tapping | `item`, `taps`, `unit`, `note` |
| `order` | Put the steps in order | `order`, `who`, `end`, `endSecret`, `consume` |

Every step takes `id`, `goal` and `help`. The help note shows `help` as the how-to line; `explore` also has `insideHelp` for the woods. Most also take `stamp`; `catch` and `cook` take `star`.

**Places:** `gate`, `well`, `table`, `board`, `pan`, `kettle`. The gate and table are fixed to `explore` and `craft`; use the others for `at`.

**Limits:** gather at most 4 kinds of item plus 1 guarded item, and offer up to 6 secret items.

## Reusing it for other subjects

The types are not only for cooking. A water-cycle quest could use `explore` to find sun, sea and cloud, `cook` to heat water until it evaporates, `craft` to arrange the cycle, and `order` as the recap.
