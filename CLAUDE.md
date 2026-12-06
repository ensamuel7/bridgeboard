# BridgeBoard notes

Monorepo: `api/` (Savy app in Dex) and `web/` (React 19 + Vite + Tailwind 4, shadcn-style components on Radix). `docs/API.md` is the contract both sides build against; change it first.

## Conventions the owner asked for
- Models: struct, `fn query()`, `forward query()`, relationships; called as `Task.findOrFail(id)`, `Task.where(...)`. Name complex queries in the model (`Task.forWeek`, `Task.dueBetween`) instead of raw SQL in controllers. Models only read; no side effects.
- Authorization lives on routes: `api.patch("/tasks/:task", ...).can("tasks.update")`, answered by `app/gates/membership.dx`. Controllers never check permissions.
- Services (`app/services/`, imported as `XService`) do every write: perform it, record it with `audit.record`, announce the event, so the API, the MCP tools and the seeders all do the same. Domain rules about the data (`response.abort...`) live there too. Names read as verbs with the acting user last: `ColumnService.delete(column, by)`, `BoardService.archive(board, by)`.
- Controllers are HTTP only: validate, read route ids, call one service function (or a model read for a GET), shape with a resource, respond. Single-use helpers are private functions at the bottom of their controller.
- Resources are pure shape mapping with no queries; load relationships first (`with([...])`) or set them (`comment.author = me`).
- One step per line: get the data, then return it. Never `response.created(R.make(Service.create(...)))`.
- Events live in `app/events/`, one file per event with `name()` and `dispatch(...)`; `app/events/events.dx` maps each to its listeners, as `app/jobs/jobs.dx` does for jobs.
- Routes are one `register()` read top to bottom, sections as prefixes (`let task = api.prefix("/tasks/:task")`).
- Helpers live in `app/helpers/`, one name per job across the app: `dates.now()` for a timestamp, `dates.today()`, `dates.week(n)`, `optional.text()` for empty-to-null. Search before adding one; never a second helper doing the same thing under another name. Framework strings go through Savy's `Str`.
- No app middleware unless the app needs its own: Savy's defaults already add the security headers, and throttling is on the routes.
- Named arguments where values would be ambiguous (`history.record(task.id, by: me.id, kind: "moved", ...)`).
- No mention of Laravel in code or comments. No file-header comments.
- Web: side sheets rather than modals; every change of a task's column opens the confirmation sheet.

## Verifying
- `cd api && dex build main.dx` must build with no lint findings.
- Smoke: migrate:fresh, `db:seed`, `serve` and `queue:work`, then exercise login, board, create (replay the same `clientId`), move with and without `confirmed`, a Viewer creating (403), an upload and byte-identical download, webhooks against a local receiver checking `X-BridgeBoard-Signature` (a local receiver needs `WEBHOOKS_ALLOW_PRIVATE=true` in `api/.env`; run the worker as `queue:work --queue=default,webhooks`).
- `pnpm typecheck && pnpm build`. The deployed binary serves `web/dist` from `api/public` through `route.fallback`.

## Deploying to DexRail
The Dockerfile fetches dex and Savy by the versions in `Dockerfile` and `api/dex.mod`, dropping the `replace` line. One repo-built service from the root `Dockerfile`: main port 8000, an extra address `host/live 8080` for LiveThing with `LIVE_URL=wss://<host>/live`, a volume at `/app/storage`, env from `api/.env.example` with `APP_KEY`, `BROADCAST_SECRET`, `TRUSTED_PROXIES` (Traefik's pod network), the Postgres credentials (`DB_SSLMODE=require` for a database on another machine) and `SEED_DEMO=true` for the public demo.
