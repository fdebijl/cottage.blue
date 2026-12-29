# Implementation plan: the bare framework

This plan covers the framework for cottage.blue without any content. It builds on [PLAN.md](PLAN.md), [ADR 001](adr/001-application-stack.md), [ADR 002](adr/002-atproto-integration.md), [ADR 003](adr/003-sprite-pipeline.md), [ADR 004](adr/004-room-model.md), [ADR 005](adr/005-live-rooms.md), the [art direction](ART_DIRECTION.md) and the decisions in [GAPS.md](GAPS.md).

"No content" means placeholder boxes, a flat garden colour and the existing [moth sprites](design/round-7/sprites) (Luna, Pip and Atlas). There is no furniture catalogue, no real minigames and no seasonal art.

## Structure

```
apps/web         React UI + Pixi canvas
apps/server      HTTP API, OAuth, Colyseus rooms
apps/ingest      Jetstream consumer
packages/core    Grid, room model, commands, economy and game rules (pure TypeScript)
packages/art     Sprites drawn in code: moths, furniture, fixtures and rooms (pure TypeScript)
packages/render  Pixi renderer, no React or networking
packages/lexicon blue.cottage.* schemas and validation
packages/db      Postgres schema and queries
```

Every room edit is a command, such as `place`, `move`, `paint` or `remove`. A pure function in `core` validates and applies it. The client uses it for instant feedback and undo, and the server uses it as the authority.

## Phases

The phases are ordered by risk, and each ends in something that runs. Phases 4 and 5 can overlap.

### Phase 0: Foundation

- [x] Monorepo with the packages above, type checking, linting and tests
- [x] CI
- [x] Local Postgres and migrations
- [x] A hello-world deployed to the homelab server over HTTPS

**Done when:** a push deploys the web client and the server.

### Phase 1: Renderer

- [x] Walk, sit and generic interaction poses in the moth generator
- [x] Baking one sprite sheet per avatar, with one test accessory
- [x] Isometric projection and its inverse, matching the grid in the art direction
- [x] Depth sorting for multi-tile and stacked items
- [x] Hit testing
- [x] Whole-number scaling to fit the room, with the garden filling the rest of the screen, including on tall phones
- [x] A zoomed-in camera for mobile that follows the player's moth, with matching hit testing
- [x] Asset manifest and loader
- [x] Palette swaps for furniture
- [x] Animated avatar in 8 directions, played from its baked sheet
- [x] A test of fading or outlining items hidden behind the moth
- [x] A check on a real phone: frame rate, room size, camera and tap targets

**Done when:** an 8 × 8 room with a multi-tile sofa in all four rotations, a window, and a moth that walks and sits sorts correctly and runs smoothly on a phone. This also decides whether ADR 001 is accepted.

**Result of the hiding test:** a moth behind furniture should fade through it, which is now the default. Showing furniture through the moth does not work, because both a fade and an outline spoil its face. While decorating, the whole moth fades instead.

### Phase 2: Room model and editor

- [x] Room and avatar models, with dimensions stored as data
- [x] Commands, collision checks and undo, on whole tiles
- [x] Rotating furniture in quarter turns
- [x] Wall and floor slots for finishes, windows, doors and hanging items
- [x] Timbers and sun patches that follow the windows and doors
- [x] Editor and avatar panels in React
- [x] Local saves
- [x] A stub inventory in which the player owns everything

**Done when:** you can decorate a room, reload, and get the same room back.

The rules, and why undo is a command too, are in [ADR 004](adr/004-room-model.md). Tapping with a finger selects an item first, so that a full room can still be scrolled; a mouse can drag anything right away. **Not tested on a real phone yet.** To see how smoothly it runs there, open the page with `?stats`.

### Phase 3: Multiplayer

- [x] Colyseus rooms as a thin layer over `core`
- [x] Pathfinding and movement, with moths able to walk through each other
- [x] Chat and presence
- [x] Reconnection
- [x] Durable room drafts in Postgres, and draining rooms before a deploy
- [x] Live edits, with owner and guest permissions

**Done when:** two browsers share a room, and the server rejects edits from a guest.

How it works, and what is still a proposal, is in [ADR 005](adr/005-live-rooms.md). A cottage stays in the browser until its owner invites someone. Until there are accounts, a key in that browser makes them the owner. **Not tested on a real phone yet**, and not over a real mobile connection either.

### Phase 4: Identity and atproto

- [ ] OAuth with a confidential client, and cookie sessions
- [ ] ADR for the room and avatar lexicons
- [ ] Lexicons with validation, and saving to the repo with a record version check
- [ ] Furniture catalogue, published as records in cottage.blue's own repo
- [ ] Room thumbnails rendered on the server
- [ ] Fetching records from the owner's PDS on first sign-in or first visit
- [ ] Jetstream consumer with a stored cursor and idempotent writes
- [ ] Room entry rules and blocks

**Done when:** you can sign in and save, and an edit made outside cottage.blue shows up. Publish the lexicons only after this phase.

### Phase 5: Economy

- [ ] Append-only currency ledger with idempotency keys
- [ ] Inventory, replacing the stub
- [ ] Daily allowance
- [ ] Prices, allowances and payouts in configuration
- [ ] Shop shell with placeholder items
- [ ] Ownership checks on live rooms

**Done when:** double-clicks and retries cannot duplicate money or items, and forged repo records grant nothing.

### Phase 6: Minigame host and launch safety

- [ ] Minigame interface: lobby, turns, hidden state, scoring and payouts
- [ ] A dummy game for 1-8 players
- [ ] Reporting and moderation tools
- [ ] Rate limits
- [ ] Monitoring and alerts

**Done when:** the dummy game runs from lobby to payout, and a reported message reaches a moderator.

## Decisions

- **Renderer:** start with PixiJS, and build a Phaser version only if phase 1 fails.
- **Room size:** start with 8 × 8 tiles, and confirm it on real phones in phase 1. The default has to grow to suit 10 visitors.
- **Visitors:** owners choose how many can be in their cottage at once, up to 20 and 10 by default.
- **Chat:** every message is kept for 30 days, for admins only.
- **Camera:** fixed, except on mobile, where it may zoom in and follow the player's moth.
- **Grid:** positions and footprints are whole tiles. Sprites may be smaller than their footprint or stick out slightly.
- **Rotation and light:** furniture has four views, with light from the upper left baked into each. There is no dynamic lighting.
- **Avatars:** bake one sheet of about 80 sprites per player on save, instead of rendering every combination up front or stacking layers live.
- **Ownership:** count items per type ("owns 3 chairs, placed 2") instead of giving each one an ID. Colours and variants belong to the placement.
- **Source of truth:** the repo holds the last saved layout, the Colyseus room holds the live one, and Postgres holds money, items and unsaved drafts.
- **Lexicons:** use test accounts only until the end of phase 4, because published schemas are very hard to change.

## Risks

- **Avatar customization:** every accessory must fit 3 bodies in 8 directions and every pose. One hat does, because it is drawn from the measurements of the head. Accessories on the mantle, such as brooches, are still unproven.
- **Depth sorting:** multi-tile and stacked items break simple `x + y` sorting. The renderer sorts by footprint instead, which only works for footprints that are boxes and do not overlap.
- **Mobile camera:** zooming in hides part of the room, so players can miss friends or chat off-screen, and decorating has no moth to follow. Test both on a real phone.
- **Moth size:** including antennae, Pip is about 63px tall, Luna 78px and Atlas 83px, against 104px walls. Atlas will hide the most furniture, so use it as the worst case when testing.

## Out of scope

Physics, dynamic lighting, seasonal variants, player-made posters, Bluesky NPCs, embeddable widgets, private spaces, multiple rooms per person and our own PDS.
