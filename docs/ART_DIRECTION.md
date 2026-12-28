# Art direction: Storybook

Cottage.blue looks like a page from a well-loved picture book: isometric pixel art, brown ink outlines, earthy autumn colours, and handmade things that show a little wear. Cosy and slightly wonky, never glossy.

This guide is for anyone, human or agent, who draws rooms, furniture, gardens or accessories.

![The reference room](design/round-4/room-2-storybook.png)

**This image is the source of truth.** Look at it before you draw anything. If this text and the image disagree, follow the image. The [version with moths](design/round-7/storybook-with-moths.png) shows the three player characters in place.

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

These come from the furnished room in [`proto/avatars/room.mjs`](../proto/avatars/room.mjs) and the pieces in [`packages/art`](../packages/art/src/furniture/designs.ts), and work next to the moths:

| Object | Height (px of `z`) |
|---|---|
| Coffee table | 17 |
| TV console | 18 |
| Sofa seat | 18 |
| Side table | 20 |
| Chair seat | 21 |
| Table lamp | 29 |
| Sofa back | 42 |
| Chair back | 47 |
| Floor lamp | 68 |
| Bookshelf | 76 |
| Door | 86 |
| Pip | 56, or 63 with antennae |
| Luna | 70, or 78 with antennae |
| Atlas | 76, or 83 with antennae |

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

![Luna, Atlas and Pip in the reference room](design/round-7/storybook-with-moths.png)

| Body | Shape | Mantle | Own colours (light to dark) |
|---|---|---|---|
| [Luna](design/round-7/moth-1-luna.png) | Medium, softly rounded, two slim tails | Open at the front, eyespots | Sage `#e2e8b6` `#bfd296` `#94b27e` `#698b69` |
| [Pip](design/round-7/moth-2-pip.png) | Tiny, big head, stubby antennae | Closed at the front, plain with a pale hem | Rose `#fbdccd` `#f0b4a8` `#da8788` `#ad5f76` |
| [Atlas](design/round-7/moth-3-atlas.png) | Large, wide cape, big feathery antennae | Open at the front, wavy line, wing windows, dotted hem | Russet `#e8a067` `#ca7342` `#a04e35` `#73333a` |

All three share a mantle, a fluffy ruff, big shiny eyes, a small smile and blushing cheeks. Never remove or cover the ruff and the eyes: they are what makes the character recognisable.

- **The approved sprites** are in [`docs/design/round-7/sprites`](design/round-7/sprites), named `<body>-<direction>.png`. There are eight directions per body. The game draws the same moths in code, and a test checks that both match. To approve a new look, run `npm run art:preview` and copy `previews/art/sprites` there.
- **Placement:** every sprite is 140 × 130 px, with the feet at `(69, 118)`. Put that point on the floor position.
- **Don't rescale a sprite** to make a smaller or larger moth. Size comes from the body type.
- **Don't re-outline or tint them.** They already use Storybook colours, and their plum outline sets them apart from the brown-inked scenery.
- **Colour is separate from shape.** Any palette in [`palettes.ts`](../packages/art/src/moth/palettes.ts) works on any body; see the [shape and colour sheet](design/round-6/shapes-x-colours.png), which still shows the larger Atlas and longer tails of round 6. Its Hawk, Ermine and Tiger rows are explorations, not body types.
- **Mind the footprint.** A moth stands on one tile of 56 px wide. Wings, tails and antennae may stick out a little, but not much: Atlas and Luna are both just over 70 px wide.
- **Check furniture against all three.** Pip must not vanish behind it, and Atlas needs room to stand beside it.
- **Draw clothing and accessories for each body.** Heads, ruffs and mantles differ in size and position, so one drawing won't fit all three. The mantle hides most of the body, so favour hats, scarves, brooches and things to hold.
- **Nothing goes over the face**, not even to show furniture that a moth is standing in front of.

### Poses

| Pose | Frames | What moves |
|---|---|---|
| Idle | 2 | The second frame is a blink |
| Walk | 4 | The feet step out from under the mantle, the body bobs and rocks, and the antennae and tails lag behind |
| Sit | 1 | The mantle sinks into the seat, the soles stick out in front, and the tails are tucked in |
| Interact | 3 | A paw reaches out at chest height, below the ruff |

A pose is a handful of numbers in [`poses.ts`](../packages/art/src/moth/poses.ts), so it works for every body, colour and accessory at once.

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

## Drawing in code

Moths, furniture and the room itself are drawn in [`packages/art`](../packages/art). Look at the result after every change:

```sh
npm run art:preview   # every pose, rotation and colour, in previews/art
npm run art           # updates the furniture and fixtures that the game loads
```

### Furniture

Add a design to [`designs.ts`](../packages/art/src/furniture/designs.ts). It consists of boxes, with `x` and `y` in tiles, `z` in pixels and the front towards positive `y`:

```ts
const chest: FurnitureDesign = {
  footprint: { width: 2, depth: 1 },
  height: 20,
  surface: 20, // small things can stand on top
  variants: {
    sage: tones('#c4cfae', '#93a07a', '#808e6b'),
    barn: tones('#c4785f', '#a85a45', '#8f4a3c')
  },
  blocks: (paint) => [
    block([0.1, 1.9], [0.1, 0.9], [0, 20], {
      side: uprightWood(paint, 3),
      // The seam of the lid, only on the front
      front: (fromLeft, fromBottom) => (Math.abs(fromBottom - 13) < 0.6 ? INK : paint[1]),
      top: paint[0]
    })
  ]
};
```

You only describe the piece once. The code turns it, shades the right side, inks the edges, casts the shadow and recolours it.

- Give each side its own pattern with `front`, `back`, `left` and `right`. Patterns count from the left edge as you look at that side, so they are never mirrored.
- Boxes may touch, but not overlap. Otherwise there is no right order to draw them in.
- `round` takes the corners off, which suits anything soft.
- Set `isSmall` for anything that may stand on a table.
- For something to sit on, add `seats` and the space above them as `occupied`. Whatever is in front of that space, such as an armrest, will cover the sitter. The shadow of the sitter falls on every top at the height of the seat.
- The colours in `variants` are the only ones that change. Everything else, such as legs, keeps its own.

### Windows, doors and things on the wall

Add a design to [`fixtures/designs.ts`](../packages/art/src/fixtures/designs.ts). It covers whole tiles of 28 px along the wall, and is drawn on a flat wall, with the distance from the left edge and the height in px:

```ts
const poster: FixtureDesign = {
  kind: 'hanging',
  width: 1,
  variants: { barn: tones('#c67c64', '#b2634b', '#964f40') },
  draw: (canvas, [light, base]) =>
    canvas.face(4, 24, 52, 80, (fromLeft, z) => {
      const fromEdge = Math.min(fromLeft - 4, 24 - fromLeft, z - 52, 80 - z);

      return fromEdge < 1 ? INK : z > 70 ? light : base;
    })
};
```

- The code slants it for both walls, darkens the left one, and never mirrors it.
- Leave about 4 px free on both sides, where the timbers are.
- A window needs `glass`, which gives the sunlight on the floor its shape. Only the right wall lets the sun in.
- The room puts timbers beside windows and doors by itself, but not beside anything that hangs.

### Paint, paper and floors

Finishes in [`finishes.ts`](../packages/art/src/room/finishes.ts) are drawn while the game runs, because a room can have any size. Each one is a function from a position to a colour. Keep them quieter than the furniture, and try them in a whole room: `npm run art:preview` draws a few.

### Accessories

A hat in [`hats.ts`](../packages/art/src/moth/hats.ts) gets the position, size and direction of the head, and is drawn from those. That way one hat fits all three bodies. Check that it leaves the eyes free, and that the antennae still stick out.

### Rules for every drawing

- Use the seeded `hash()` and `valueNoise()`, never `Math.random()`, so every render is identical.
- Compute patterns from the position on the surface, not from the position on the screen.

### The prototypes

`proto/` holds the renderer that was used to find the style. The garden and the seasonal variants only exist there. It is plain Node without dependencies:

```sh
node proto/rooms/run.mjs storybook   # one room
node proto/rooms/run.mjs 5           # all the seasonal variants
```

This overwrites the matching files in `previews/`, which is not checked in. The images linked from these docs are copies in `docs/design/`; copy a file across to update one.

| File | Contents |
|---|---|
| `proto/core.mjs` | Pixel buffer, shapes, outlines, PNG export |
| `proto/rooms/iso.mjs` | Isometric faces, walls, noise |
| `proto/rooms/storybook.mjs` | The reference room |
| `proto/rooms/cottage/kit.mjs` | Reusable trees, bushes, fences, ponds and paths |
| `proto/rooms/cottage/*.mjs` | Seasonal variants |

Draw from back to front, in order of `x + y`. The garden sits below the floor: `P(x, y, -9)` in the reference room. For `ground()`, pass the height with its sign (`-9`) if the pattern has to line up with the grid.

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
