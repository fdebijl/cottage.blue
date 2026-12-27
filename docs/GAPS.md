# Gaps and open decisions

Findings from a review of [PLAN.md](PLAN.md), the [implementation plan](IMPLEMENTATION.md), [ADR 001](adr/001-application-stack.md), [ADR 002](adr/002-atproto-integration.md), the [art direction](ART_DIRECTION.md) and the prototypes in `proto/`, on 2026-12-27.

The stack and the atproto approach hold up. The gaps are mostly in the product itself, plus a few decisions that become permanent once the lexicons are published. The ADRs' external claims were not re-checked.

Tick an item once it is decided, and link to the ADR or document that settles it.

## Before phase 1

### 1. Room size and occupancy

- [ ] Decided

The [round 6 lineup](design/round-6/lineup-in-room.png) shows seven moths filling an empty 6 × 6 room. With furniture, hanging out with friends and interior design compete for the same 36 tiles. There is no occupancy cap, and nothing says whether moths block each other.

**Suggestion:** mock up four moths in a fully furnished room, then choose between smaller moths, bigger rooms and a camera that can pan.

### 2. Furniture rotation

- [ ] Decided

No document says whether furniture can rotate. Light is baked in from the upper left and the two front faces have different tones, so sprites cannot be mirrored. Each rotatable item needs 2-4 drawn views, multiplied by its variants. This drives the art budget and affects the placement schema.

### 3. Grid resolution

- [ ] Decided

The plan puts everything on a grid, but the prototype places furniture at fractions such as `1.2` to `2.6`. Collision, pathfinding and the lexicon all depend on the choice between whole, half and quarter tiles.

Height (`z`) is measured in pixels while `x` and `y` are in tiles. Publishing that would leak renderer details into the schema, which ADR 001 rules out.

### 4. Scaling on phones

- [ ] Decided

Integer scaling on a 390 × 844 phone at 3× density:

| Scale to fit | Scale | Tile size (CSS px) |
|---|---|---|
| The 512px canvas | 2× | about 37 × 19 |
| The room, about 348px wide | 3× | 56 × 28 |

Fitting the whole canvas also uses only 30% of the screen height.

**Suggestion:** scale to the room and crop the garden. The garden art then has to cover very different aspect ratios.

### 5. Avatar rendering and poses

- [ ] Decided

The implementation plan assumes flat sprites with aligned layers. `proto/moths/moth.mjs` instead generates any shape, palette and direction from parameters, at about 6 ms per sprite on the development machine.

Choose generated or layered avatars. If they are generated, other apps need the generator or a rendered fallback image. Walking and sitting are not planned either way.

## Before publishing lexicons

### 6. Furniture catalogue

- [ ] Decided

Other apps have no way to know what a given item is, beyond a fallback image copied into every placement.

**Suggestion:** publish the catalogue as records in den.blue's own repo, and have rooms reference them. This also needs a policy for retired and redrawn items.

### 7. Conflicts between live and saved rooms

- [ ] Decided

The plan names a source of truth for each kind of data, but not what happens when:

- an outside edit arrives while the room is live
- our own older save comes back through Jetstream after newer edits
- the PDS is down, or the OAuth session has expired, at save time
- a deploy restarts Colyseus and drops unsaved edits

**Suggestion:** keep a durable draft in Postgres, compare record versions on save, and drain rooms before deploys.

### 8. Images from user repos

- [ ] Decided

Users can put any image in their own repo, so a room thumbnail could show anything in our UI. Player-made posters would raise the same issue.

**Suggestion:** render thumbnails on the server, or only trust ones we made.

## Product

### 9. Playing alone

- [ ] Decided

This is the biggest product risk. Hanging out needs two people online at once, which will be rare at launch. The plan does not cover:

- visiting a room while its owner is away
- guestbooks, notes or gifts
- finding friends' rooms, or what counts as a friend: mutuals, follows or an invite
- share links with a good Bluesky preview card

### 10. Decorating before sign-in

- [ ] Decided

Newcomers currently face another provider's signup screen before they can do anything.

**Suggestion:** use the local saves from phase 2 to let people decorate first, and carry the room over when they sign in.

### 11. Economy balance

- [ ] Decided

Generous starting money, a daily allowance and minigame payouts have only the shop to offset them, so the currency is likely to inflate.

- Decide on gifting and trading early. Either one makes farming with free accounts worthwhile.
- Night Shift At The Lamp Shop is single-player, so its scores need server-side checks before they pay out.

### 12. Funding

- [ ] Decided

In-game currency will never be sold. No document covers hosting costs or how they are paid.

## Safety and legal

### 13. Moderation and privacy

- [ ] Decided

Chat arrives in phase 3, but reporting only in phase 6. Mute, kick, block and report should work before strangers are let in.

Still undecided:

- a minimum age
- how long chat is kept, given that reports need evidence
- data export and account deletion
- what happens when two people who block each other meet in a third person's room

### 14. Art licence

- [ ] Decided

The repository's MIT [LICENSE](../LICENSE) makes no exception for the art, so it appears to allow anyone to reuse the moth commercially. If that is not intended, license the assets separately before the repository goes public.

## Contradictions between documents

- [ ] Seasonal variants must keep window and door positions, but players can move both. In the reference room, the wall timbers and sun patches are also hardcoded around the current windows.
- [ ] The art direction says not to redraw the moth and calls it cream and mint. Round 6 introduces new shapes and palettes.
- [ ] ADR 002 has follow-ups on finding random posts, content terms and an author opt-out. None are in the implementation plan, although two of the four minigame ideas depend on Bluesky posts.

## Suggested next steps

1. Add a phase 0.5 using the prototype: one furnished room, four moths, a rotatable sofa and a seated moth, viewed on a real phone. This tests items 1-5 before a renderer is built around them.
2. Write the ADR for the room and avatar lexicons, covering items 2, 3 and 5-8.
3. Write one page answering: "I open den.blue alone on a Tuesday. What do I do?"
