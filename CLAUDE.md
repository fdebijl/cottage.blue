# cottage.blue

A virtual living room for atproto: isometric pixel art in the browser, multiplayer rooms, moths. Work follows the phases in [docs/IMPLEMENTATION.md](docs/IMPLEMENTATION.md); tick items off there as they land. Decisions live in [docs/adr](docs/adr), open questions in [docs/GAPS.md](docs/GAPS.md).

## Layout

npm workspaces, all named `@cottage/*`:

- `apps/web`: React UI and the Pixi canvas, built by Vite
- `apps/server`: HTTP API and Colyseus rooms, and later OAuth. Runs the migrations on startup
- `apps/ingest`: Jetstream consumer
- `packages/core`: grid, room model, commands, moths and rules, and `LiveRoom`, which runs a room with visitors. Pure TypeScript: no DOM, Node or framework imports
- `packages/art`: sprites drawn in code, and the generated furniture and fixtures (windows, doors, hangings) in `assets`. Runs in the browser and on the server, so no Pixi, DOM or Node imports outside `scripts` and tests
- `packages/render`: Pixi renderer. No React or networking, and no rules: it draws what it is told
- `packages/lexicon`: `blue.cottage.*` schemas and validation
- `packages/db`: Drizzle schema, queries and migrations
- `proto`: throwaway art prototypes, not linted or type-checked

## Commands

- `npm run dev`: Postgres on port 5460, migrations, server, ingest and web on http://localhost:5173
- `npm run lint`, `npm run typecheck`, `npm test`
- `npm run art`: regenerate `packages/art/assets` after changing furniture or fixtures. A test fails if you forget
- `npm run art:preview`: draw every pose, rotation and colour to `previews/art`, to look at your changes
- `npm run db:generate -- --name <what-changed>`: write a migration after editing `packages/db/src/schema.ts`. Never edit a migration that has been pushed
- `docker compose --profile app up --build --wait`: run the production images, as CI does

## Conventions

- There is no build step for the packages, the server or ingest: Node runs the `.ts` files directly. Import with the `.ts` extension, and don't use enums, decorators, namespaces or parameter properties.
- The browser holds no authority. Rules live in `core`, and the server checks every edit, price and payout against them. `applyCommand` is the only way to change a room.
- A room with visitors runs in `LiveRoom`, on the server or in the browser of someone who is alone. `CottageRoom` only connects it to Colyseus, and Colyseus state is not used ([ADR 005](docs/adr/005-live-rooms.md)). Check everything a browser sends in `readAction`, and raise `PROTOCOL` when an open tab can no longer talk to the server.
- Positions are in tiles, with tile (2, 3) running from (2, 3) to (3, 4). Heights and drawings are in native pixels, and only the camera knows about screen pixels.
- Dependencies are pinned to exact versions. Colyseus and other 0.x packages can break on a minor.
- TypeScript stays on 6 until typescript-eslint supports 7.
- The web image enforces a Content-Security-Policy, which the dev server does not. Check the production image when you add an external host, inline script or worker.
- Everything the server offers is under `/api`, WebSockets included, so that a reverse proxy needs only one rule for it.

## Deployment

A push to `main` runs the checks, then publishes one Docker Hub repository, `fdebijl/cottage.blue`, with a tag per service: `web-latest`, `server-latest`, `ingest-latest`, and `<service>-sha-<commit>` for each build. A new service needs a target in the `Dockerfile` and an entry in the matrix in `.github/workflows/docker-publish.yml`.

Dependabot updates merge themselves once the checks pass, except majors and 0.x minors.

## Art direction

Before drawing or changing anything visual (rooms, furniture, gardens, avatars, accessories), read [docs/ART_DIRECTION.md](docs/ART_DIRECTION.md) and look at the reference room it links to.
