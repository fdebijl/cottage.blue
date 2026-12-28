# 002: Use public repos, Jetstream and existing PDSes for atproto integration

- **Status:** Accepted
- **Date:** 2026-12-26
- **Deciders:** Floris de Bijl

## Context

[PLAN.md](../PLAN.md) wants as much data as possible in the user's atproto repo, so that other appviews can render it, for example as a small room display on a Bluesky profile. Real-time interaction and the economy run on our own servers and database.

This ADR settles which atproto services we run, which we rely on, and what goes in the user's repo. It answers these open questions:

- Do we publish room data in a repo or in a space?
- How do we make the room lexicon generic enough for other appviews?
- Should the architecture allow for more than one room?
- What infrastructure do we need to interface with Jetstream?
- Should we have our own PDS?

It builds on the stack in [001](001-application-stack.md), and covers the follow-up ADRs listed there on public repos versus spaces and on running a PDS. The room and avatar schemas themselves still need their own ADR.

## Options considered

### Room data: public repo records

- Pro: Any app can render a room or avatar without our involvement.
- Pro: Uses the same sync path as all other public atproto data.
- Con: Anyone can read a room's layout, even if entry is friends-only.

### Room data: spaces

Atproto's permissioned data, in [public beta since 1 December 2026](https://atproto.com/blog/the-spaces-public-beta-is-now-live).

- Pro: Restricts who can read a room, and data still lives in the user's PDS.
- Con: Only apps granted access can read it, which conflicts with rendering rooms elsewhere.
- Con: Access covers the whole space, and [a record can only be in one space](https://atproto.com/guides/spaces).
- Con: Needs a separate sync path, on a protocol that is weeks into beta.

### Sync: Bluesky's public Jetstream

- Pro: Nothing to host except our own consumer.
- Pro: [The live stream needs no authentication](https://atproto.com/blog/introducing-bluesky-protocol-services), and v2 can replay history with an API token.
- Con: We have to trust its output instead of verifying it, and depend on Bluesky running it. It can be self-hosted.

### Sync: Tap

- Pro: [Verifies data, backfills repos automatically and redelivers unacknowledged events](https://atproto.com/blog/introducing-tap).
- Con: A Go service with its own database that we have to deploy and monitor.
- Con: Labelled beta at its December 2025 launch. Its current status is unconfirmed.

Consuming the raw firehose or running a relay was rejected: both mean handling full-network volume for a small set of our own collections.

### Accounts: existing PDS providers

- Pro: No accounts to host, and newcomers can [sign up during the OAuth flow](https://atproto.com/blog/network-account-management).
- Con: Signup happens on another provider's screens, under its branding.

### Accounts: our own PDS

- Pro: Full control over signup and branding.
- Con: Brings backups, account recovery, abuse handling and moderation.
- Con: Bluesky's relay [caps new PDSes at 100 accounts](https://bsky.network/docs/rate-limits/) by default.

## Decision

We will rely on existing Atmosphere infrastructure, and add only a small sync consumer to the application, database and web client from 001. We will not run our own relay, PDS, labeler or feed generator at launch.

- **Room data:** avatars and rooms are public repo records. Our server controls who can enter a room, and the UI must say that the layout is public. Spaces can later power opt-in private rooms.
- **Sync:** a Jetstream consumer filtered to `blue.cottage.*`, with a stored cursor and idempotent writes. It mainly catches edits and deletions made outside cottage.blue, and handles account and identity events. We read records from the owner's PDS on first sign-in or first visit.
- **Accounts:** people sign in with any Atmosphere account, and newcomers are sent to an existing provider.
- **OAuth:** the backend is a confidential client using `@atproto/oauth-client-node`, and the browser only holds an HTTP-only session cookie. Browser-only clients are [limited to two-week sessions](https://atproto.com/specs/oauth).
- **Permissions:** [granular access](https://atproto.com/guides/permission-requests) to our own collections in a published permission set, plus a separate blob permission for player-made posters. We do not use the `transition` scopes, which are [due to be phased out](https://atproto.com/blog/atproto-roadmap-2027).
- **Economy:** currency, item ownership and minigame results are never read from a repo. A PDS [accepts records whose lexicon it does not know](https://atproto.com/specs/lexicon), so we validate every record and check ownership when rendering a live room.
- **Bluesky data:** minigames and NPCs read from `public.api.bsky.app` through a server-side cache. We respect labels, blocks and the logged-out visibility setting.

The lexicons will follow these rules:

- **Namespace:** `blue.cottage.*`, kept flat, because each namespace group needs its own `_lexicon` DNS record.
- **Record keys:** [`any`](https://atproto.com/specs/record-key) for rooms, with `self` for the main room and TIDs for later ones. The avatar uses `literal:self`.
- **Extensibility:** [open unions](https://atproto.com/guides/lexinomicon) for furniture, walls, floors and decorations. Renderers must tolerate unknown types.
- **Catalogue:** furniture is published as records in cottage.blue's own repo, with a footprint and fallback image. Each placement carries a position, a rotation and a reference to its catalogue record.
- **Thumbnails:** rendered by our server. Our UI never trusts a thumbnail from a user's repo.
- **Dimensions:** stored as data, so room sizes can vary.
- **Required fields:** as few as possible.

Jetstream was chosen over Tap because v2 added history replay, we can read from the owner's PDS where authenticity matters, and it avoids hosting a Go service with its own database.

## Consequences

**Easier**

- There is little infrastructure to run, and no user accounts to host.
- Multiple rooms and private rooms can be added without replacing the room lexicon.

**Harder**

- Other apps may show items the user does not own.
- Repo writes must happen on save, not on every drag, because Bluesky's hosts [limit writes per account and requests per IP](https://bsky.network/docs/rate-limits/).
- We depend on Bluesky's Jetstream and AppView.

**Cost of reversal**

- **Lexicons:** very high once published. Fields can only be added as optional, size limits cannot change, and anything else [needs a new schema name](https://atproto.com/specs/lexicon). The domain is part of every name.
- **Public room data:** high. Records can be deleted, but copies held by others cannot be recalled.
- **Sync:** low, as long as the consumer stays separate from the indexing code.
- **PDS:** low. We can add our own later without affecting existing users.

**Follow-up work**

- Confirm the final domain, then create the publishing account and the `_lexicon` DNS record.
- Write the ADR for the room and avatar lexicons, after reviewing the sprite format of [rpg.actor](https://atproto.com/blog/rpg-actor).
- Decide how a live room shows items the user does not own.
- Find a source of random posts for "Mid or Hit". Unauthenticated post search returned a 403 on 2026-12-26.
- Check the content terms for using Bluesky posts in games, and decide on an opt-out for authors.
- Define reporting, blocking and moderation for chat and rooms before launch, including legal obligations.
- Test granular permissions and signup on several PDS providers, and confirm that Jetstream v2 delivers the account and identity events we need.

## References

- [001: Application stack](001-application-stack.md)
- [PLAN.md](../PLAN.md)
- Spaces: [introduction](https://atproto.com/guides/spaces), [public beta](https://atproto.com/blog/the-spaces-public-beta-is-now-live) and [sync](https://atproto.com/blog/space-sync)
- Lexicons: [specification](https://atproto.com/specs/lexicon), [style guide](https://atproto.com/guides/lexinomicon), [publishing](https://atproto.com/guides/publishing-lexicons) and [record keys](https://atproto.com/specs/record-key)
- Sync: [Jetstream v2](https://atproto.com/blog/introducing-bluesky-protocol-services) and [Tap](https://atproto.com/blog/introducing-tap)
- Auth: [OAuth specification](https://atproto.com/specs/oauth), [permission requests](https://atproto.com/guides/permission-requests) and [signup flow](https://atproto.com/blog/network-account-management)
- [Bluesky rate limits](https://bsky.network/docs/rate-limits/)
- [Atproto roadmap 2027](https://atproto.com/blog/atproto-roadmap-2027)
- Precedent: [rpg.actor](https://atproto.com/blog/rpg-actor)
