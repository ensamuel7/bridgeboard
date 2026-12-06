# BridgeBoard notes

Monorepo: `api/` (Savy app in Dex) and `web/` (React 19 + Vite + Tailwind 4, shadcn-style components on Radix). `docs/API.md` is the contract both sides build against; change it first.

## Conventions the owner asked for
- Models: struct, `fn query()`, `forward query()`, relationships; called as `Task.findOrFail(id)`, `Task.where(...)`. Name complex queries in the model (`Task.forWeek`, `Task.dueBetween`) instead of raw SQL in controllers.
- Authorization lives on routes: `api.patch("/tasks/:task", ...).can("tasks.update")`, answered by `app/gates/membership.dx`. Controllers never check permissions.
- Controllers are slim. A service holds only work shared by more than one caller (controller and seeder, or several controllers); single-use helpers are private functions at the bottom of their controller.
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
- Smoke: migrate:fresh, `db:seed`, `serve` and `queue:work`, then exercise login, board, create (replay the same `clientId`), move with and without `confirmed`, a Viewer creating (403), an upload and byte-identical download, webhooks against a local receiver checking `X-BridgeBoard-Signature`.
- `pnpm typecheck && pnpm build`. The deployed binary serves `web/dist` from `api/public` through `route.fallback`.

## Deploying to DexRail
dex v0.9.58 and Savy v0.2.0 are released; the Dockerfile drops the `replace` line and fetches both. Savy's GitHub repo is private, so the build needs it public or a token to fetch it. One repo-built service from the root `Dockerfile`, main port 8000, an extra address `host/live 8080` for LiveThing, a volume at `/app/storage`, env from `api/.env.example` with `APP_KEY` (`bridgeboard key:generate` prints into .env), `BROADCAST_SECRET`, the Postgres credentials and `SEED_DEMO=true`.

## Known gaps
- Dex closures capture locals by value, so writes inside a lambda are lost silently; `DB.transaction` returns the closure's value for this reason. A compiler error on assigning to a captured local would catch it.
- A generic `T` cannot be `void` or an array (`T[]` of arrays), so `DB.transaction` closures return a value such as a count.
- Savy's SQLite pool can keep a stale schema across connections after a DROP and re-CREATE of an index (see Savy TECHNICAL.md); Postgres is unaffected.
