# 001: Use PixiJS, React and Colyseus as the application stack

- **Status:** Accepted
- **Date:** 2026-12-26
- **Deciders:** Floris de Bijl

## Context

[PLAN.md](../PLAN.md) leaves the framework choice open for both the web client and the real-time API. The stack has to support:

- Isometric pixel art on a grid with a camera that is fixed except for a zoomed-in follow mode on mobile, correct depth sorting, and layered, recolourable sprites.
- A room editor that approaches an interior design tool, plus deep avatar customization.
- A lot of conventional UI around the room: shop, inventory, customization panels, chat and minigame cards.
- Real-time rooms and minigames for 1-8 players, including card games with hidden hands.
- An economy controlled by our server, with currency that can never be bought with real money.
- Room and avatar data in the user's atproto repo, in a form other appviews can consume.

We assume a solo developer or small team that prefers TypeScript.

## Options considered

### Option A: PixiJS v8, React 19 and Colyseus 0.18

PixiJS renders the room, React renders the UI, and Colyseus runs rooms and minigames on a long-running Node server.

- Pro: PixiJS is a sprite renderer without game engine conventions to work around, which suits a fixed camera and a custom editor.
- Pro: Colyseus has per-client state views for hidden hands, reconnection, client prediction, and types shared between client and server.
- Pro: One long-running Node process can also hold outbound connections and run physics ticks.
- Pro: The Habbo-style clients Nitro and Scuti also use PixiJS, though older major versions.
- Con: We have to build the isometric grid, depth sorting and editor ourselves.
- Con: Colyseus is pre-1.0 and has essentially one maintainer.

### Option B: Phaser 4, React 19 and Colyseus 0.18

As option A, with a full game framework in place of PixiJS.

- Pro: More built-in recolouring, including eight tint modes and a gradient map filter.
- Pro: Actively maintained, with a stable 4.x release line.
- Con: Brings a full game framework where we mostly need a renderer.
- Con: The gradient map is not an exact palette swap, so a custom shader may still be needed.
- Con: The fast GPU tilemap layer does not support isometric maps, although this matters little for a small room.

### Option C: PixiJS v8, React 19 and Cloudflare Durable Objects

As option A, with each room running as a Durable Object.

- Pro: Cheap for idle rooms, because hibernating objects incur no duration charge.
- Pro: No servers to manage.
- Con: Rooms cannot hibernate while running a tick loop, and outgoing WebSockets such as a Jetstream connection never hibernate.
- Con: We would have to build state sync, hidden state and prediction ourselves, or add a library for them.
- Con: Ties the room server to Cloudflare.

Excalibur, Three.js, Godot, Nakama, Rivet, SpacetimeDB, boardgame.io, Svelte, SolidJS and Vue were not compared in enough depth to accept or reject.

## Decision

We will use option A, in a TypeScript monorepo:

- **Room rendering:** PixiJS v8, called directly instead of through `@pixi/react`.
- **UI:** React 19.
- **Rooms and minigames:** Colyseus 0.18 on Node 22 or later.
- **atproto:** `@atproto/lex` and OAuth with write access limited to our own collections. A small Jetstream consumer syncs repo data, as set out in [002](002-atproto-integration.md).
- **Economy:** Postgres, written only by our server.
- **Physics:** none in the first release. Rapier is the preferred engine if we add it.

We will start with a single application plus the Jetstream consumer, and split out services only when scaling requires it.

Colyseus was chosen over Durable Objects because it provides the multiplayer features we need and supports continuous simulation. That part of the decision is well supported by documentation. Choosing PixiJS over Phaser is a judgment call: we found no reliable direct comparison and have not benchmarked either. Postgres is a conventional default and was not compared with alternatives.

This ADR stays Proposed until a PixiJS prototype confirms the renderer choice, in phase 1 of the [implementation plan](../IMPLEMENTATION.md). We will only build a Phaser version if that prototype fails.

### Results of the prototype

| Question | Result |
|---|---|
| Depth sorting | Works for sofas in all four rotations, lamps on a table, and moths that walk and sit. A test checks 300 random rooms |
| Recolouring | Exact, on the CPU and without a shader. See [003](003-sprite-pipeline.md) |
| Crisp pixels | Every native pixel is a whole, uniform block of screen pixels |
| Our own work per frame | With 8 moths, about 5 ms on a desktop slowed down 6 times. A frame at 60 fps has 16.7 ms |
| Content-Security-Policy | Runs under the production policy, including the worker |
| Download | About 200 KB of compressed JavaScript, most of it PixiJS and React |
| **Frame rate on a real phone** | **Not measured yet** |

The frame rate is the only open question. The prototype ran without a GPU, which says nothing about phones. Open the test panel on a phone, turn on "Eight moths" and read the frames per second. If it stays close to the refresh rate of the screen, this ADR can be accepted.

## Consequences

**Easier**

- Client and server can share types, game rules and simulation code.
- The UI can use the React ecosystem without affecting the room renderer.
- Rooms, minigames and the economy can be developed and deployed together at first.

**Harder**

- We own the isometric grid, depth sorting, hit testing and palette swapping.
- State has to be passed explicitly between React and the PixiJS renderer.
- Colyseus upgrades may contain breaking changes, so we need to pin its version.

**Constraints**

- Users can edit their own repos, so a furniture record does not prove ownership. The server must hold ownership and currency, and check room records against them.
- Game and economy rules must live in plain TypeScript modules, with Colyseus rooms as a thin layer on top.

**Cost of reversal**

- **PixiJS:** high once the editor and avatar renderer exist, so it should be tested first.
- **Colyseus:** moderate if the rules stay in separate modules. Networking and state sync would need rewriting.
- **React:** moderate and limited to the UI.
- **Published data:** this decision publishes nothing to user repos. Lexicons will be much harder to change once other appviews use them, so they must not contain PixiJS or Colyseus-specific details.

**Follow-up work**

- Measure the frame rate of the prototype on a real phone. If it falls short, build the same room in Phaser 4 and compare.
- Write a separate ADR for the room and avatar lexicons. Public repos versus spaces and running our own PDS are covered in [002](002-atproto-integration.md).

## References

- [002: Use public repos, Jetstream and existing PDSes for atproto integration](002-atproto-integration.md)
- [003: Draw sprites in code, and recolour them by replacing their palette](003-sprite-pipeline.md)
- [PLAN.md](../PLAN.md)
- [Implementation plan](../IMPLEMENTATION.md)
- [Colyseus 0.18](https://colyseus.io/blog/colyseus-018-is-here/), [0.17](https://colyseus.io/blog/colyseus-017-is-here/), [reconnection](https://docs.colyseus.io/room/reconnection) and [netcode](https://docs.colyseus.io/netcode)
- [PixiJS 8.16](https://pixijs.com/blog/8.16.0) and [`@pixi/react`](https://pixijs.com/blog/pixi-react-v8-live)
- Phaser changelogs: [4.0](https://raw.githubusercontent.com/phaserjs/phaser/HEAD/changelog/v4/4.0/CHANGELOG-v4.0.0.md) and [4.2](https://raw.githubusercontent.com/phaserjs/phaser/HEAD/changelog/v4/4.2/CHANGELOG-v4.2.0.md)
- Durable Objects: [WebSockets](https://developers.cloudflare.com/durable-objects/best-practices/websockets/) and [pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)
- atproto: [TypeScript SDKs](https://atproto.com/blog/ts-sdk-upgrades), [Jetstream v2](https://atproto.com/blog/introducing-bluesky-protocol-services), [permission sets](https://atproto.com/guides/permission-sets) and [spaces beta](https://atproto.com/blog/the-spaces-public-beta-is-now-live)
- [Rapier determinism](https://rapier.rs/docs/user_guides/javascript/determinism)
- Precedents: [nitro-renderer](https://github.com/billsonnn/nitro-renderer), [scuti-renderer](https://www.npmjs.com/package/scuti-renderer) and [rpg.actor](https://atproto.com/blog/rpg-actor)
