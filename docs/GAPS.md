# Gaps and open decisions

Findings from a review of [PLAN.md](PLAN.md), the [implementation plan](IMPLEMENTATION.md), [ADR 001](adr/001-application-stack.md), [ADR 002](adr/002-atproto-integration.md), the [art direction](ART_DIRECTION.md) and the prototypes in `proto/`, on 2026-12-27. The decisions below were made the same day.

A ticked item is decided. Anything it leaves unsettled is listed under it as **Still open**.

| Open | Waiting for |
|---|---|
| [9. Playing alone](#9-playing-alone) | A section in PLAN.md |
| [10. Decorating before sign-in](#10-decorating-before-sign-in) | On hold |
| [11. Economy balance](#11-economy-balance) | Feedback from the first users |
| [13. Moderation and privacy](#13-moderation-and-privacy) | An ADR |
| [15. Bluesky posts in minigames](#15-bluesky-posts-in-minigames) | A decision before any post-based minigame |

## Before phase 1

### 1. Room size and occupancy

- [x] Decided: bigger rooms

Seven moths fill an empty 6 × 6 room, so rooms get bigger. The moths keep their size, and can walk through each other.

The camera stays fixed on larger screens. On mobile, where the whole room is likely to be too small, it may zoom in and follow the player's moth.

The starting size is 8 × 8, or 64 tiles instead of 36. This is a proposal to test in phase 1. The table shows the largest whole-number scale at which the whole room fits on screen:

| Room | Native size | Phone, 390pt at 3× | Phone, 360pt at 3× | Phone, 414pt at 2× | 1080p, browser window |
|---|---|---|---|---|---|
| 6 × 6 | 348 × 292 | 3× | 3× | 2× | 3× |
| **8 × 8** | 460 × 348 | 2× | 2× | 1× | 2× |
| 10 × 10 | 572 × 404 | 2× | 1× | 1× | 2× |

**Still open:**

- The default size of a room. Owners choose how many moths can be in their cottage at once, up to 20 and 10 by default ([ADR 005](adr/005-live-rooms.md)). That is a crowd on 8 × 8 tiles, so the default size has to follow.
- Whether two moths can stop on the same tile. Phase 3 only allows it if there is no other place, so they don't hide each other.
- How the mobile camera works while decorating, when there is no moth to follow. Phase 2 has a proposal to try on a real phone: dragging the floor scrolls, dragging a selected item moves it and scrolls at the edges, and a button shows the whole room.

### 2. Furniture rotation

- [x] Decided: furniture can rotate, with fixed lighting for now

Furniture has four views, one per quarter turn. Light always comes from the upper left and is baked into each view, so there is no dynamic lighting. Views cannot be mirrored, because the two front faces have different tones.

Furniture drawn in code gets its views cheaply: turn the shape, and `fy` and `fx` still shade whichever faces end up in front.

### 3. Grid resolution

- [x] Decided: whole tiles only

Positions and footprints are whole tiles. A moth or a chair takes one tile, and a sofa takes two or more. The sprite may be smaller than its footprint or stick out slightly, but collision and pathfinding only look at the footprint.

**Still open:** the unit for height in the lexicon. It is now in pixels, which would leak renderer details. Settle this in the lexicon ADR.

### 4. Scaling on phones

- [x] Decided: scale to the room and crop the garden, or zoom in and follow the moth on mobile

The renderer picks the largest whole-number scale at which the room fits, and the garden fills the rest of the screen. If that makes the room too small on mobile, it zooms in to a larger whole-number scale and follows the player's moth ([gap 1](#1-room-size-and-occupancy)). There is no fixed canvas size any more.

The garden must work on tall screens. With the whole room in view on a 390 × 844 phone at 3× density, an 8 × 8 room at 2× needs a scene of 585 × 1266 native pixels.

### 5. Avatar rendering and poses

- [x] Decided: pre-rendered, with walking, sitting and generic interactions

The number of permutations is only a problem if we render every combination up front. Instead, **bake one sprite sheet per player when they save their avatar**. Body, palette and clothing are inputs to the bake, so they do not multiply the sprites.

| Pose | Frames |
|---|---|
| Idle, including a blink | 2 |
| Walk | 4 |
| Sit | 1 |
| Generic interaction | 3 |
| **Total** | **10 frames × 8 directions = 80 sprites** |

The generator draws all of them in 0.1-0.2 seconds on the development machine, and a sheet is 24-50 KB. For comparison, rendering 3 bodies × 6 palettes × 10 hats × 10 scarves up front would take 144,000 sprites.

Each new animation frame adds 8 sprites per player. Each new hat adds none, but has to fit all three bodies.

**Still open:** who bakes the sheets that other players see, the server or every browser. Settle this in phase 4 ([ADR 003](adr/003-sprite-pipeline.md)).

## Before publishing lexicons

### 6. Furniture catalogue

- [x] Decided: publish the catalogue as records in cottage.blue's own atproto repo

Rooms reference catalogue records instead of copying a fallback image into every placement.

**Still open:** what happens to retired and redrawn items. Settle this in the lexicon ADR.

### 7. Conflicts between live and saved rooms

- [x] Decided

- Postgres keeps a durable draft of each room, so a restart, a failed save or an expired session loses nothing.
- Saves compare record versions, so our own older saves are recognised and outside edits are not overwritten unnoticed.
- Rooms are drained before a deploy.

**Still open:** who wins when an outside edit arrives while the room is live. Suggestion: keep the live room, and offer the owner the outside version.

### 8. Images from user repos

- [x] Decided: allow player-made posters, and render room thumbnails on the server

Our UI only shows thumbnails that our server rendered, never an image from a user's repo that claims to be one.

Posters do let players put any image in a room, and that image will also appear in the thumbnail. They therefore depend on the moderation ADR ([gap 13](#13-moderation-and-privacy)) and should not launch before it.

## Product

### 9. Playing alone

- [ ] Left open for now; to be covered in PLAN.md

This is the biggest product risk. Hanging out needs two people online at once, which will be rare at launch. Still to cover:

- visiting a room while its owner is away
- guestbooks, notes or gifts
- finding friends' rooms, or what counts as a friend: mutuals, follows or an invite
- share links with a good Bluesky preview card

### 10. Decorating before sign-in

- [ ] On hold

Newcomers currently face another provider's signup screen before they can do anything.

**Suggestion:** use the local saves from phase 2 to let people decorate first, and carry the room over when they sign in. The saves exist now, and already work without an account. A cottage only moves to the server when its owner invites someone ([ADR 005](adr/005-live-rooms.md)).

### 11. Economy balance

- [ ] Deferred until the first users have tried it

The first wave of users is the test panel. Until then, err on the side of too generous: earning should not be a grind, but coins should still be worth earning.

Keep prices, allowances and payouts in configuration, so they can change without a release.

**Still open:**

- Gifting and trading. Either one makes farming with free accounts worthwhile.
- Night Shift At The Lamp Shop is single-player, so its scores need server-side checks before they pay out.

### 12. Funding

- [x] Decided: not an issue

The server is paid for and runs in a homelab, which is enough for the number of users we expect.

## Safety and legal

### 13. Moderation and privacy

- [ ] Open; to be settled in an ADR on moderation and rate limiting

Chat arrives in phase 3, but reporting only in phase 6. Mute, kick, block and report should work before strangers are let in. Until then, only people with a link can come in, but the owner cannot make them leave.

The ADR should cover:

- a minimum age
- data export and account deletion, chat messages included. Decided on 2026-12-29: every message is kept for 30 days, for admins only ([ADR 005](adr/005-live-rooms.md))
- a privacy statement, which should mention that
- what happens when two people who block each other meet in a third person's room
- player-made posters, including in thumbnails ([gap 8](#8-images-from-user-repos))
- rate limits

### 14. Art licence

- [x] Decided: working as intended

The MIT [LICENSE](../LICENSE) covers the art as well as the code. Anyone may reuse it, including commercially.

### 15. Bluesky posts in minigames

- [ ] Open

Two of the four minigame ideas, Whose Skeet Is It Anyway? and Mid or Hit, depend on Bluesky posts. [ADR 002](adr/002-atproto-integration.md) lists follow-ups that no phase covers:

- a source of random posts for Mid or Hit, since unauthenticated search returned a 403
- the content terms for using posts in games
- an opt-out for authors

This does not block the framework, because phase 6 only builds a dummy game. It must be settled before work starts on either minigame.

## Contradictions between documents

- [x] **Seasonal variants and movable windows.** Seasonal variants are a later nice-to-have, limited to the garden and possibly the static parts of the walls. Furniture, windows, doors, moths and other dynamic assets have no seasonal versions. Separately, the base room still has to draw its timbers and sun patches around wherever the player puts the windows; this is now in phase 2.
- [x] **Old and new moths.** Round 6 is correct, with a smaller Atlas and shorter tails since round 7. The art direction already describes Luna, Pip and Atlas.
- [x] **Bluesky follow-ups missing from the plan.** Now [gap 15](#15-bluesky-posts-in-minigames).

## Suggested next steps

1. Open the test room on a real phone, preferably also one with 2× density. This tests items 1-5.
2. Write the ADR for the room and avatar lexicons, covering items 2, 3 and 5-8.
3. Write one page answering: "I open cottage.blue alone on a Tuesday. What do I do?"
