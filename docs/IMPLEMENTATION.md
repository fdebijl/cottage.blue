# Implementation plan: the bare framework

This plan covers the framework for den.blue without any content. It builds on [PLAN.md](PLAN.md), [ADR 001](adr/001-application-stack.md), [ADR 002](adr/002-atproto-integration.md) and the [art direction](ART_DIRECTION.md).

"No content" means placeholder boxes, a flat garden colour and the existing [moth sprites](design/round-6/sprites) (Luna, Pip and Atlas). There is no furniture catalogue, no real minigames and no seasonal art.

## Structure

```
apps/web         React UI + Pixi canvas
apps/server      HTTP API, OAuth, Colyseus rooms
apps/ingest      Jetstream consumer
packages/core    Grid, room model, commands, economy and game rules (pure TypeScript)
packages/render  Pixi renderer, no React or networking
packages/lexicon blue.den.* schemas and validation
packages/db      Postgres schema and queries
```

Every room edit is a command, such as `place`, `move`, `paint` or `remove`. A pure function in `core` validates and applies it. The client uses it for instant feedback and undo, and the server uses it as the authority.

## Phases

The phases are ordered by risk, and each ends in something that runs. Phases 4 and 5 can overlap.

### Phase 0: Foundation

- [ ] Monorepo with the packages above, type checking, linting and tests
- [ ] CI
- [ ] Local Postgres and migrations
- [ ] A deployed hello-world over HTTPS

**Done when:** a push deploys the web client and the server.

### Phase 1: Renderer

- [ ] Isometric projection and its inverse, matching the grid in the art direction
- [ ] Depth sorting for multi-tile and stacked items
- [ ] Hit testing
- [ ] Integer scaling of the 512 × 384 canvas, including on phones
- [ ] Asset manifest and loader
- [ ] Palette swaps
- [ ] Layered avatar in 8 directions, with one test accessory
- [ ] A test of fading or outlining items hidden behind the moth

**Done when:** a room with a multi-tile sofa, a window and a moth with a recoloured wing layer sorts correctly and runs smoothly on a phone. This also decides whether ADR 001 is accepted.

### Phase 2: Room model and editor

- [ ] Room and avatar models, with dimensions stored as data
- [ ] Commands, collision checks and undo
- [ ] Wall and floor slots for finishes, windows, doors and hanging items
- [ ] Editor and avatar panels in React
- [ ] Local saves
- [ ] A stub inventory in which the player owns everything

**Done when:** you can decorate a room, reload, and get the same room back.

### Phase 3: Multiplayer

- [ ] Colyseus rooms as a thin layer over `core`
- [ ] Pathfinding and movement
- [ ] Chat and presence
- [ ] Reconnection
- [ ] Live edits, with owner and guest permissions

**Done when:** two browsers share a room, and the server rejects edits from a guest.

### Phase 4: Identity and atproto

- [ ] OAuth with a confidential client, and cookie sessions
- [ ] ADR for the room and avatar lexicons
- [ ] Lexicons with validation, and saving to the repo
- [ ] Fetching records from the owner's PDS on first sign-in or first visit
- [ ] Jetstream consumer with a stored cursor and idempotent writes
- [ ] Room entry rules and blocks

**Done when:** you can sign in and save, and an edit made outside den.blue shows up. Publish the lexicons only after this phase.

### Phase 5: Economy

- [ ] Append-only currency ledger with idempotency keys
- [ ] Inventory, replacing the stub
- [ ] Daily allowance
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
- **Room size:** launch with 6 × 6 tiles. About 8 × 8 is the practical maximum for the fixed canvas.
- **Ownership:** count items per type ("owns 3 chairs, placed 2") instead of giving each one an ID. Colours and variants belong to the placement.
- **Source of truth:** the repo holds the last saved layout, the Colyseus room holds the live one, and Postgres holds money and items.
- **Lexicons:** use test accounts only until the end of phase 4, because published schemas are very hard to change.

## Risks

- **Avatar customization:** each of the three body types is one flat sprite per direction, with any held item baked in. Clothing, wings and held items need aligned layers for 3 bodies in 8 directions, multiplied by any animation frames. Prove this in phase 1, before drawing a wardrobe.
- **Depth sorting:** multi-tile and stacked items break simple `x + y` sorting. Restrict items to box-shaped footprints.
- **Moth size:** including antennae, Pip is about 63px tall, Luna 78px and Atlas 93px, against 104px walls. Atlas will hide the most furniture, so use it as the worst case when testing.

## Out of scope

Physics, Bluesky NPCs, embeddable widgets, private spaces, multiple rooms per person and our own PDS.
