# 005: Run live rooms in `core`, and send what happens instead of what is

- **Status:** Proposed
- **Date:** 2026-12-29
- **Deciders:** Floris de Bijl

## Context

Phase 3 of the [implementation plan](../IMPLEMENTATION.md) puts several people in one room. The server has to decide what happens, everyone has to see the same thing, and it should feel as quick as playing alone. [001](001-application-stack.md) chose Colyseus for this, with the rules outside of it. [004](004-room-model.md) made every edit a command that the browser and the server can both apply.

There are no accounts until phase 4, but a room already needs an owner.

## Options considered

### Synchronizing a room: Colyseus state

Colyseus compares its own state objects several times per second and sends the differences.

- Pro: Built in, including for people who come in later or reconnect.
- Con: The room would exist twice: as the plain data of `core`, and as a Colyseus schema that has to follow it.
- Con: Differences and messages arrive separately, so the browser cannot tell which of its own edits a difference already contains.

### Synchronizing a room: a list of events

The server sends the whole room once, and then every command and every other event, in the order in which they happened.

- Pro: Both sides run the same code on the same commands, so they end up with the same room.
- Pro: The server answers every edit in order, so the browser can show its own edits right away, and take back only those that are refused.
- Con: We have to send everything again after a lost connection, and notice it if a browser gets out of step.

### Moving moths: positions

- Pro: The browser only draws what it receives.
- Con: Many messages, and moths that stutter on a bad connection.

### Moving moths: where they are going

The server sends the path of a moth when it changes its mind. Everyone works out the rest.

- Pro: One small message for a whole walk, which always looks smooth.
- Pro: A room where nobody does anything costs the server nothing.
- Con: Browsers are a fraction of a second apart.

### Owners without accounts: a session cookie

- Pro: Scripts cannot read it, and phase 4 needs one anyway.
- Con: Browsers send cookies along with requests from other websites, so this needs protection that a key does not.

### Owners without accounts: a key in the browser

- Pro: Simple, and easy to replace. The server only stores a hash of it.
- Con: Whoever clears their browser loses their cottage. If the server says that a cottage is gone, the browser keeps the key under `cottage.blue/set-aside`, but nothing reads it yet.

## Decision

`LiveRoom` in [`packages/core`](../../packages/core/src/live-room.ts) is a room with visitors in it, and decides about everything that happens there: moving, talking, dressing and editing. It knows nothing about connections. [`CottageRoom`](../../apps/server/src/cottage-room.ts) connects it to Colyseus, which takes care of connections, reconnecting and shutting down, but synchronizes nothing itself.

**Playing alone** runs the same `LiveRoom` in the browser, without a server. A cottage only moves to the server when its owner invites someone. That way, a newcomer needs no server to look around, which keeps [gap 10](../GAPS.md#10-decorating-before-sign-in) open, and visitors who never invite anyone leave nothing in our database.

**Identity** is a random key that the server hands out with the cottage. Whoever has it is the owner, and everyone else is a guest. The ID in the link is random too, so only people with the link can come in.

**In the browser:**

- Your own edits and steps are visible right away. An edit disappears again if the server refuses it.
- Nobody can edit while disconnected. Edits and messages that were on their way are sent again, and the server ignores the ones it already had. A server that restarted has forgotten which ones those are, so the browser compares the room with its own edits.
- A browser that gets out of step asks for the whole room again.

**Losing the connection:** the moth waits for 30 seconds. After that, or after a restart of the server, the browser comes in through the door again by itself. A closed tab leaves right away.

**Visitors:** the owner chooses how many moths fit in at once, from 1 to 20 and 10 by default. Whoever is inside already can stay, and owners can always come home.

**Chat:** the server writes down every message, with the name of whoever said it, and deletes it after 30 days. This is only for admins, to look into what happened after a complaint: nothing in the game shows it, and people who come in later see nothing from before. The chat tells players that messages are kept.

**Saving:** the server saves a room at most once per second while it changes, when the last visitor leaves, and before it stops. Every save has a revision and a writer, so if two servers have the same room open, the one that is behind lets go of it instead of overwriting the other.

**Our own entrance:** browsers come in through `POST /api/cottages/:id/visits`. The routes of Colyseus itself are switched off, because they let anyone open rooms, and add headers that let every website read our API.

Two moths only stop on the same tile if there is no other place, because they would hide each other ([gap 1](../GAPS.md#1-room-size-and-occupancy)). This is a proposal, to adjust once people have tried it.

## Consequences

**Easier**

- The rules of a live room are tested without a network. One test puts a slow connection between three players, and checks that they end up with the same room and that nobody jumps.
- Phase 4 only has to replace the way in which the server finds out who someone is.

**Harder**

- A change to the events or actions can break browsers that are still open. Raise `PROTOCOL` when it does, and they ask the player to reload.
- Anything that everyone should see needs an event of its own.

**Constraints**

- The reverse proxy has to pass on WebSockets under `/api`. Traefik does so without any configuration.
- All visitors of a cottage must reach the same server process, so there can only be one, and an update has to stop the old one before it starts the new one. Running several needs a shared registry, which Colyseus offers through Redis.
- Chat messages are personal data. Nothing may show them to players, and backups of the database should not outlive them for long.
- Colyseus is pinned to exact versions, and its defaults have to be checked at every update. The tests cover the ones we depend on.

**Cost of reversal**

Low for the key and the values above. Moderate for the events: replacing them with Colyseus state affects the connection code on both sides, but not the rules.

**Follow-up work**

- Make rooms bigger by default, because 10 moths are a crowd on 8 × 8 tiles.
- A privacy statement that mentions the chat, and a way for admins to read it without SQL. Until then: `select said_at, name, role, text from chat_messages where cottage_id = '…' order by said_at`. The ID is in the link to the cottage.
- Mute, kick and block, before links are shared with strangers ([gap 13](../GAPS.md#13-moderation-and-privacy)).
- Limit how many cottages someone can create, in phase 6. The database grows with every invitation until then.
- Connect a cottage to an account in phase 4, and decide what happens to those of people who never sign in.

## References

- [Implementation plan](../IMPLEMENTATION.md)
- [001: Use PixiJS, React and Colyseus as the application stack](001-application-stack.md)
- [004: Change rooms through commands that know how to undo themselves](004-room-model.md)
- [Colyseus: reconnection](https://docs.colyseus.io/room/reconnection) and [graceful shutdown](https://docs.colyseus.io/server/graceful-shutdown)
