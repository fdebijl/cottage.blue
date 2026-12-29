# 004: Change rooms through commands that know how to undo themselves

- **Status:** Proposed
- **Date:** 2026-12-28
- **Deciders:** Floris de Bijl

## Context

Phase 2 of the [implementation plan](../IMPLEMENTATION.md) needs a room that players can decorate, undo and save. From phase 3 on, several people share that room, and the server decides what is allowed. The model therefore has to work the same way in the browser and on the server, and should not get in the way of the lexicons in phase 4.

This ADR covers the model inside our own code. The published records still need their own ADR.

## Options considered

### Undo: keep earlier versions of the room

- Pro: Simple, and always possible.
- Con: In a shared room, going back to an earlier version also throws away what someone else did in the meantime.
- Con: The server cannot check a whole room as easily as one change.

### Undo: a command that does the opposite

Applying a command returns the new room, and the command that turns it back into the old one.

- Pro: Undo is an ordinary edit, so the server needs nothing special for it.
- Pro: Only takes back what the player did themselves.
- Con: It can be refused, for example because someone has put a plant in the empty spot.

### Furniture on a table: a position relative to the table

- Pro: Moving the table only changes one item.
- Con: Everyone who reads a room has to know the table, and how to rotate, before they can place a lamp.

### Furniture on a table: a position in the room, and the item it stands on

- Pro: Every item can be drawn and checked on its own.
- Con: Moving or turning a table has to move everything on it.

## Decision

A room is plain data: a size, a finish for each of the five surfaces, and one list of items. An item is either on the floor (a tile, a rotation, and possibly the item it stands on) or on a wall (which wall, and the first tile along it). Furniture, windows, doors and pictures all use the same six commands: `place`, `move`, `remove`, `recolour`, `paint` and `batch`.

`applyCommand` in [`packages/core`](../../packages/core/src/command.ts) is the only way to change a room. It returns the new room with a command to undo it, or the reason why it refused. Positions on a table are positions in the room, and `move` takes the items on it along.

The rules:

- Everything covers whole tiles, on the floor as well as along the walls. Two things cannot share one.
- Only small furniture can stand on other furniture, and nothing can stand on that.
- The tiles in front of a door stay free, and the last door cannot be removed, because visitors need to come in somewhere.
- A player cannot place more of a type than they own. Until phase 5 they own everything.

What exists comes from a catalogue that is passed in, so `core` knows no names of furniture. The manifest written by `npm run art` already has the right shape.

A saved room is never trusted. `restoreRoom` rebuilds it by placing every item again under the same rules, and leaves out what is not allowed. A room without a door gets a new one if there is space. It works for local saves now, and for records from a repo later.

## Consequences

**Easier**

- The server in phase 3 can use the same function as its authority.
- New rules only have to be added in one place, and also hold for old saves.
- A test applies hundreds of random commands and undoes them again, which catches most mistakes in the rules.

**Harder**

- An undo can be refused in a shared room. The player gets to see why.
- An item that this version does not know is left out of the room, and is gone from the save after the next edit. For local saves, the browser keeps a copy of the original under `cottage.blue/set-aside`, but nothing reads it yet. Records in a repo need something better.

**Constraints**

- Names are unique across furniture, fixtures and finishes, because the inventory counts by type.
- Undoing puts removed items at the end of the list, so the order of the list means nothing.

**Cost of reversal**

Low until rooms are published. Local saves have a version number, and nobody depends on them yet.

**Follow-up work**

- Check the shape of commands that arrive over the network, and limit how large and how deep a `batch` can be. `applyCommand` ignores fields it does not know, but relies on the ones it does know being there. Done in phase 3 by [`readCommand`](../../packages/core/src/read-action.ts).
- Decide in the lexicon ADR how to keep unknown items, and how to express heights.

## References

- [Implementation plan](../IMPLEMENTATION.md)
- [Gaps 3, 7 and 10](../GAPS.md)
- [002: Use public repos, Jetstream and existing PDSes for atproto integration](002-atproto-integration.md)
- [005: Run live rooms in `core`](005-live-rooms.md)
- [003: Draw sprites in code, and recolour them by replacing their palette](003-sprite-pipeline.md)
