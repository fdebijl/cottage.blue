# 003: Draw sprites in code, and recolour them by replacing their palette

- **Status:** Proposed
- **Date:** 2026-12-28
- **Deciders:** Floris de Bijl

## Context

Phase 1 needs avatars with poses and accessories, furniture in four rotations that players can recolour, and rooms of any size with windows anywhere. The same art has to be drawn in two places: in the browser, where players see their choices right away, and later on the server, for [room thumbnails](../IMPLEMENTATION.md).

[001](001-application-stack.md) left open how to recolour furniture, because PixiJS has no exact palette swap. The generators in `proto/` had proven the look, but were throwaway code.

## Options considered

### Recolouring: a shader

- Pro: One texture serves every colour.
- Con: PixiJS needs a custom batcher, or a separate draw call per recoloured item.
- Con: The server would need its own implementation for thumbnails.

### Recolouring: replacing the palette on the CPU

Sprites are stored as palette indices. A colour variant replaces some of the entries before the texture is uploaded.

- Pro: Exact by definition, and plain TypeScript that also runs on the server.
- Pro: No shaders, so nothing that differs between phones.
- Con: Every combination of item and colour in a room is a separate texture. They are small, and PixiJS still draws many textures in one batch.

### Reading pixels: through a canvas

- Pro: The browser decodes any image format.
- Con: Brave and Firefox may add noise to pixels read from a canvas to prevent fingerprinting. That breaks exact recolouring, and hit testing by the pixel.

### Reading pixels: our own PNG decoder

- Pro: Gives the palette indices directly, in every browser and in Node. About 100 lines, because `DecompressionStream` does the hard part.
- Con: Only reads PNG files with a palette and 8 bits per pixel.

## Decision

We will draw sprites in code, in `packages/art`: plain TypeScript without PixiJS, a DOM or Node APIs, shared by the browser and the server.

- **Avatars** are baked into one sheet in a web worker, from a body, a palette and accessories.
- **Rooms** are drawn at runtime too, because their size and windows are data.
- **Furniture** is drawn ahead of time by `npm run art`, into indexed PNG files and a manifest that are both checked in. The renderer only knows those files, so a hand-drawn PNG can replace a generated one. If a file cannot be loaded, it draws a plain box of the right size, so that collisions, seats and lamps on a table still make sense.
- **Colours** are ramps in the manifest that replace palette entries.

Furniture is built from boxes that the code rotates, sorts, shades and inks. This gives four correctly lit views from one description. It also tells us which parts are in front of someone who sits down, such as an armrest. Those parts are a separate layer.

## Consequences

**Easier**

- Hit testing by the pixel, and showing a moth through the furniture that hides it, because the pixels are at hand.
- Reviewing art: `npm run art:preview` draws every pose, rotation and colour.
- Trusting changes to the moths: a test compares them with the [approved sprites](../design/round-6/sprites), pixel by pixel.

**Harder**

- Furniture that is not made of boxes, such as plants or round tables, needs new shapes in the code or a drawn PNG.
- Artists cannot edit generated furniture without the code, or their changes are lost at the next `npm run art`. A test fails if the files and the code differ.

**Constraints**

- A sheet holds at most 256 colours. A moth uses about 60.
- Never use `Math.random()` in a drawing, because the browser and the server have to agree.

**Cost of reversal**

Low. The renderer only depends on sheets, frames and the manifest, not on how they were made.

**Follow-up work**

- Decide in phase 4 whether the server bakes avatars and stores the sheets, or every browser bakes the avatars it sees. A sheet is 24-50 KB, against 0.1-0.2 seconds of work on a desktop.
- The manifest is the forerunner of the published catalogue. Settle its heights in pixels in the lexicon ADR ([gap 3](../GAPS.md#3-grid-resolution)).

## References

- [001: Use PixiJS, React and Colyseus as the application stack](001-application-stack.md)
- [Art direction](../ART_DIRECTION.md)
- [Implementation plan](../IMPLEMENTATION.md)
