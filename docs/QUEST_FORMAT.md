# Quest format

Each quest is one JSON file in `quests/`. The engine knows step types, not lessons, so a new quest needs no engine code.

## Add a quest

1. Copy `quests/cup-noodles.json` to `quests/your-quest.json` and give it a new `id`.
2. Add `"your-quest.json"` to `quests/index.json`. Order matters: a quest must come after the ones it requires.
3. To make it follow another quest, set `"requires": ["cup-noodles"]`. A Start button appears once that quest is done.
4. In `quests/course.json`, add the quest's `id` to a module's `quests` list, or make a new module. Modules are what players choose from.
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
| `stamps`, `stars` | Skills learned, and performance stars. A stamp is `[name, description]` with an optional menu picture as a third entry. The star id `secret` is awarded automatically |
| `props` | Extra scenery: `sprite`, `x`, `z`, and optional `from` and `to` step numbers |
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
| `lab` | A run of hands-on puzzles | `game`, `at`, `levels`, optional `light` and `use` |
| `order` | Put the steps in order | `order`, `who`, `end`, `endSecret`, `consume` |

Every step takes `id`, `goal` and `help`. The help note shows `help` as the how-to line; `explore` also has `insideHelp` for the woods. Most also take `stamp`; `catch` and `cook` take `star`.

**Places:** `gate`, `well`, `table`, `board`, `pan`, `kettle`, `lantern`, `stall`, `farlamp`, `shrine`, `garden`, `westroad`, `bridge`, `eastroad`, `tower`. The gate and table are fixed to `explore` and `craft`; use the others for `at`.

**Placing people:** set `stand`, where the player talks, about 1.15 to the side of the person and 0.4 in front, so neither covers the other. Keep people out from behind the stall roof (x 9.8 to 12.8, z 13.5 to 19).

**Limits:** gather at most 4 kinds of item plus 1 guarded item, and offer up to 6 secret items.

## Labs

A lab step runs its `levels` in order. Each level follows the same beats: guess, try, see, say why.

| Field | Meaning |
|---|---|
| `title`, `say`, `after` | Heading, instruction, and what to notice afterwards |
| `guess` | Optional question first: `q`, `a`, `ok`. Any answer is fine, so guesses never cost a star |
| `why` | Optional question last: `q`, `a`, `ok`, a `no` hint per wrong answer, and `yes` |

The `circuit` lab works out the real current in every wire. Its kinds of level:

- **`build`**: drag `give` wires. Points are `b+`, `b-`, `l1`, `l2` and any `posts`. `reach` limits wire length. `answer` lets the checker prove it can be solved. `"expect": "stuck"` is for circuits meant to fail.
- **`break`**: one of the `breaks` wires is snapped at random.
- **`choose`**: pick the picture that lights. Exactly one must.
- **`count`**: watch the number of sparks on each side of the lamp.
- **`switch`**: tap `switches` until the `goal` is met. `goal` can list lamps `on`, lamps `off` and how many switches are `closed`.
- **`test`**: guess whether each of the `items` lets sparks through the gap in the `holder`.
- **`snap`**: tap the `snap` lamp to break it and see what the others do.

Boards can have several `lamps`, each with `id`, `x`, `y` and `w`. Lamp `a` has the points `a1` and `a2`. Adding `"bright": 1` to a goal means dim lamps don't count.

The `forces` lab has these kinds:

- **`race`**, **`flag`**, **`tiles`**: sleds. Ice, snow, grass and gravel slow a push by 1, 2, 4 and 8 per step, and one push is worth 16.
- **`tilt`**, **`balance`**: seesaws. A side's turning power is weight times distance.
- **`ramp`**: `max` is the biggest push allowed and `planks` the longest path. The ledge is 4 high and the bell weighs 10.
- **`chain`**: `path` is a list of `flat`, `down` and `up`, which need blocks, a ramp and a seesaw.

For a blackout, set `"lit": []` in `home`. A lab's `light` then switches on village lanterns by number, 0 to 5. `companion` makes a helper follow the player, and `tryhome` adds a safe activity to the quest book.

To add a new kind of lab, copy the shape of `js/labs/circuit.js` and add its name to `js/loader.js` and `tools/check.js`.

## Reusing it for other subjects

The types are not only for cooking. A water-cycle quest could use `explore` to find sun, sea and cloud, `cook` to heat water until it evaporates, `craft` to arrange the cycle, and `order` as the recap.
