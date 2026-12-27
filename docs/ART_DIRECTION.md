# Art direction: Storybook

Cottage.blue looks like a page from a well-loved picture book: isometric pixel art, brown ink outlines, earthy autumn colours, and handmade things that show a little wear. Cosy and slightly wonky, never glossy.

This guide is for anyone, human or agent, who draws rooms, furniture, gardens or accessories.

![The reference room](design/round-4/room-2-storybook.png)

**This image is the source of truth.** Look at it before you draw anything. If this text and the image disagree, follow the image. The [version with moths](design/round-6/storybook-with-moths.png) shows the three player characters in place.

## The rules that matter most

1. **Outline objects in brown ink**, `#4b3429`, 1px wide. Never use black.
2. **Light comes from the upper left.** Tops are lightest, front-left faces are mid-tone, and front-right faces are darkest.
3. **Use three or four flat tones per material.** No smooth gradients, blur, glow or anti-aliasing.
4. **Shadows lean plum, not grey.** Mix towards `#4b3040` or `#5a3d3a`.
5. **Keep colours earthy.** Saturated colour belongs in small doses: a door, a pumpkin, a toadstool.
6. **Everything looks handmade.** Uneven planks, blotchy plaster and pegged joints; nothing perfectly regular or machine-made.
7. **The moths are the stars.** Their colours vary, but the face and ruff are always pale, so keep large pale areas away from where they stand.

## Canvas and grid

| | Value |
|---|---|
| Native canvas | No fixed size: the room is scaled to fit and the garden fills the screen. The reference images are 512 × 384 px |
| Export scale | 3×, nearest-neighbour only (1536 × 1152) |
| Projection | 2:1 isometric; lines along the grid step 2px across, 1px down |
| Floor tile | 56 × 28 px diamond |
| Room | 8 × 8 tiles to start with. The reference room is 6 × 6 |
| Wall height | 104 px |
| Height scale | about 34 px of `z` per tile edge |
| Camera | Fixed: no rotation, panning or zoom. On mobile it may zoom in by whole numbers and follow the player's moth |

Only the two back walls are drawn. The garden always runs past every edge of the screen; the room never floats in a void.

Coordinates are `(x, y, z)`. `x` runs down-right, `y` runs down-left, and `z` is height in pixels. The back corner is `(0, 0)`. The left wall is the plane `x = 0`, and the right wall is `y = 0`.

Never mix pixel sizes. Draw at native resolution; don't scale or rotate finished sprites.

### Object heights

These come from the furnished room in [`proto/avatars/room.mjs`](../proto/avatars/room.mjs) and work next to the moths:

| Object | Height (px of `z`) |
|---|---|
| Coffee table | 17 |
| TV console | 18 |
| Chair seat | 21 |
| Chair back | 47 |
| Floor lamp | 68 |
| Bookshelf | 76 |
| Door | 86 |
| Pip | 56, or 63 with antennae |
| Luna | 70, or 78 with antennae |
| Atlas | 85, or 93 with antennae |

## Palette

Tones run from light to dark.

| Material | Colours |
|---|---|
| Ink | `#4b3429` |
| Timber | `#a57c52` `#8f6743` `#7a5538` |
| Floorboards | `#d1a874` `#c99e6b` `#c09261` `#b98a5c`, gaps `#6d4a35` |
| Plaster | `#f6e9cb` `#eedfbd` `#e4d2ac` `#d8c298` |
| Sage panelling | `#adb891` `#93a07a` `#808e6b`, gaps `#5d6a50` |
| Stone | `#c2b69c` `#b3a78f` `#a3967f` `#978b78` |
| Barn red (doors, accents) | `#b2634b` `#a85a45` `#8f4a3c` |
| Iron | `#a9a294` `#5f5a57` |
| Brass | `#e9cf8b` `#c79f55` |
| Grass | `#c3bf78` `#b1b169` `#9ca25d` `#869053`, tufts `#7f8a4e` `#6f7b45` |
| Olive leaves | `#c0bd68` `#9aa152` `#77854a` `#566840` |
| Orange leaves | `#eab35a` `#d98c3f` `#bd6a35` `#94492f` |
| Russet leaves | `#d98a5c` `#bf6343` `#9c4638` `#732f30` |
| Water | `#c9d6bd` `#86a698` `#6d9288` `#4c6f6c` |
| Toadstool | `#d9694a` `#bd4938` `#94352f`, spots `#f7ecd2` |

Start new materials from these and shift them slightly. Whites are warm cream, not `#ffffff`. Blues are dusty and rare.

Players can paint their rooms, so furniture must also survive other wall colours. The outlines do most of that work, so don't skip them.

## Line

- Outline each object's silhouette, then ink the edges where its faces meet.
- Ink the joints that explain how a thing is built: plank gaps, hinges, drawer lines, door frames.
- Texture gets no ink. Draw grain and blotches with neighbouring tones of the same material.
- Grass tufts, fallen leaves and light patches have no outline.
- Double lines are clutter. Where two inked objects touch, one line is enough.

## Light and shadow

| Surface | Treatment |
|---|---|
| Top | Lightest tone, or mixed towards `#fff3d6` |
| Front-left face, and the right wall | Base tones |
| Front-right face | Base mixed about 30% towards `#4b3040` |
| Left wall | Timber and panelling about 20% towards `#4b3040`; plaster about 20% towards `#8a6a70` |
| Floor along the walls | 0.2-tile strip, about 35% towards `#5a3d3a` |
| Shadow under furniture | About 35% towards `#5a3d3a`, spilling slightly right |
| Shadow under trees | Hatched ellipse in `#5d6438` |
| Sunlight on the floor | Slanted window shape, hatched, towards `#ffe9ad` |

Shadows and sunlight are tints: the floorboards must still show through.

## Texture

- **Wood:** long streaks along the length of the plank, with three tones at most.
- **Floorboards:** uneven widths, staggered ends, a pair of dark pegs at each end.
- **Plaster:** large soft blotches, a few specks, darker beside the beams.
- **Grass:** broad flat patches with tufts gathered in clumps, not spread evenly.
- **Leaves:** overlapping clumps, light at the upper left and dark at the lower right.

Leave calm areas. If everything is textured, nothing stands out. The floor and the plaster must stay quieter than the furniture.

## Furniture

- Build it from wood, wool, linen, stoneware, wicker, iron or brass, with visible joinery.
- Favour chunky shapes, slightly rounded, with thick legs. Thin parts disappear at this resolution.
- **Separate it from the floor.** Brown wood on brown boards gets lost, so use painted wood, fabric or a clearly lighter or darker timber.
- Give each piece one small story detail: a patch, a chipped corner, a mug ring. One is enough.
- **Fit it to whole tiles.** Footprints are whole tiles, such as 1 × 1 for a chair and 2 × 1 for a sofa. The drawing may be smaller than its footprint or stick out slightly.
- **Draw all four rotations.** Turn the object, not the light: every view is lit from the upper left, so never mirror a sprite.
- Moth jokes are welcome, but keep them small and optional.

**Modern items** such as a TV or a PlayStation should stay recognisable but be drawn by the same hand: inked outline, warm plastic greys such as `#a9a294` and `#5f5a57`, no chrome and no neon. Screens may be the brightest thing in the room, but use flat colours without a glow.

## Garden

Keep it lived-in: paths, vegetable beds, ponds, reeds, fences, toadstools. Trees and tall objects go behind the back walls or in the outer corners. Nothing in the garden may cover the floor or the door.

The garden has to fill any screen, from a wide monitor to a tall phone. Keep the important details close to the room, and make sure the area far above and below it still looks good.

## The moths

Players are moths wearing their wings as a mantle. There are three body types:

![Luna, Atlas and Pip in the reference room](design/round-6/storybook-with-moths.png)

| Body | Shape | Mantle | Own colours (light to dark) |
|---|---|---|---|
| [Luna](design/round-6/moth-1-luna.png) | Medium, softly rounded, two long tails | Open at the front, eyespots | Sage `#e2e8b6` `#bfd296` `#94b27e` `#698b69` |
| [Pip](design/round-6/moth-2-pip.png) | Tiny, big head, stubby antennae | Closed at the front, plain with a pale hem | Rose `#fbdccd` `#f0b4a8` `#da8788` `#ad5f76` |
| [Atlas](design/round-6/moth-3-atlas.png) | Large, wide cape, big feathery antennae | Open at the front, wavy line, wing windows, dotted hem | Russet `#e8a067` `#ca7342` `#a04e35` `#73333a` |

All three share a mantle, a fluffy ruff, big shiny eyes, a small smile and blushing cheeks. Never remove or cover the ruff and the eyes: they are what makes the character recognisable.

- **Use the sprites** in [`docs/design/round-6/sprites`](design/round-6/sprites), named `<body>-<direction>.png`. There are eight directions per body.
- **Placement:** every sprite is 140 × 130 px, with the feet at `(69, 118)`. Put that point on the floor position.
- **Don't rescale a sprite** to make a smaller or larger moth. Size comes from the body type.
- **Don't re-outline or tint them.** They already use Storybook colours, and their plum outline sets them apart from the brown-inked scenery.
- **Colour is separate from shape.** Any palette in `proto/moths/moth.mjs` works on any body; see the [shape and colour sheet](design/round-6/shapes-x-colours.png). Its Hawk, Ermine and Tiger rows are explorations, not body types.
- **Check furniture against all three.** Pip must not vanish behind it, and Atlas needs room to stand beside it.
- **Draw clothing and accessories for each body.** Heads, ruffs and mantles differ in size and position, so one drawing won't fit all three. The mantle hides most of the body, so favour hats, scarves, brooches and things to hold.

## Seasonal events

Base Storybook is the everyday look. The variants below are a nice-to-have for later limited-time events, not alternatives to pick from for normal work. The suggested uses are ideas, not a schedule.

| Variant | Suggested use |
|---|---|
| [Blossom](design/round-5/storybook-1-blossom.png) | Spring |
| [Glasshouse](design/round-5/storybook-5-glasshouse.png) | Summer, harvest |
| [Hollow](design/round-5/storybook-2-hollow.png) | Forest or mushroom event |
| [Snowed-in](design/round-5/storybook-3-snowed-in.png) | Winter |
| [Folk](design/round-5/storybook-6-folk.png) | Tulip season, folk festival |
| [Watercolour](design/round-5/storybook-4-watercolour.png) | None for now; see below |

A seasonal variant may only change the garden, the weather and possibly the static parts of the walls. Furniture, windows, doors, moths and other dynamic assets have no seasonal versions, so they must look at home in every variant. Keep the grid, camera, light and inked outlines, and make it work wherever the player puts the windows and doors.

The linked images predate this rule and change more than it allows. Use them for the mood of the garden and walls. Watercolour does not fit the rule, because it needs every item repainted.

## Drawing with the prototype renderer

The renderer is plain Node with no dependencies:

```sh
node proto/rooms/run.mjs storybook   # one room
node proto/rooms/run.mjs 5           # all the seasonal variants
node proto/moths/run.mjs             # moth sprites and sheets
```

This overwrites the matching files in `previews/`, which is not checked in. The images linked from these docs are copies in `docs/design/`; copy a file across to update one.

| File | Contents |
|---|---|
| `proto/core.mjs` | Pixel buffer, shapes, outlines, PNG export |
| `proto/moths/moth.mjs` | The moths: `BODY_TYPES`, `PALETTES` and `moth(body, degrees, palette)` |
| `proto/rooms/iso.mjs` | Isometric faces, walls, noise |
| `proto/rooms/storybook.mjs` | The reference room |
| `proto/rooms/cottage/kit.mjs` | Reusable trees, bushes, fences, ponds and paths |
| `proto/rooms/cottage/*.mjs` | Seasonal variants |

The basic recipe for furniture is a shadow first, then the faces inside `lay()`, which inks the silhouette for you. Save this in `proto/rooms/`:

```js
import {P, mix, vn} from './iso.mjs';
import {draw} from './storybook.mjs';

const INK = '#4b3429', PAINT = ['#c4cfae', '#93a07a', '#808e6b'];

function chest(b, x0, x1, y0, y1, h) {
  b.top(x0, x1 + .18, y0, y1 + .1, 0, (x, y, sx, sy) => mix(b.g(sx, sy), '#5a3d3a', .35));
  b.lay(q => {
    const side = (a, z, seed) => Math.abs(z - h * .62) < .6 ? INK
      : vn(a * 2.2, z * .9, seed) > .62 ? PAINT[1] : PAINT[2];
    q.fy(y1, x0, x1, 0, h, (a, z) => side(a, z, 3));
    q.fx(x1, y0, y1, 0, h, (a, z) => mix(side(a, z, 4), '#4b3040', .3));
    q.top(x0, x1, y0, y1, h, PAINT[0]);
    q.ln([x0, y1, h], [x1, y1, h], INK);
    q.ln([x1, y1, h], [x1, y0, h], INK);
    q.ln([x1, y1, 0], [x1, y1, h], INK);
  }, INK);
}

const room = draw();
chest(room, 1.1, 2.9, 3.1, 3.9, 20); // fills a 2 × 1 footprint
room.png('chest.png', 3);
```

- `fy` draws front-left faces, `fx` draws front-right faces, and `top` draws horizontal ones.
- Draw from back to front, in order of `x + y`.
- Use the seeded `hash()` and `vn()`, never `Math.random()`, so every render is identical.
- The garden sits below the floor: `P(x, y, -9)` in the reference room. For `ground()`, pass the height with its sign (`-9`) if the pattern has to line up with the grid.

## Before you call it done

Look at the exported image at full size, next to the reference room, and check:

- [ ] Does it look like it came from the same book?
- [ ] Are outlines brown, 1px and unbroken?
- [ ] Is the light coming from the upper left on every object?
- [ ] Are the pixels crisp and all the same size?
- [ ] Can you recognise the object at 1× scale?
- [ ] Does it stand out from the floor and both walls?
- [ ] Does it work next to Luna, Pip and Atlas, and do they still draw the eye?

## Common mistakes

| Mistake | Fix |
|---|---|
| Pastel or candy colours | Move towards ochre, sage and russet |
| Black or missing outlines | Use `#4b3429` |
| Grey shadows | Mix towards plum |
| Noise on every surface | Keep texture to one or two materials and leave the rest calm |
| Straight, evenly spaced planks | Vary the widths and stagger the ends |
| Patterns that run along the screen instead of the grid | Compute them from `x` and `y`, not `sx` and `sy` |
| Fantasy-tavern gloom | Keep it daytime, warm and tidy |
