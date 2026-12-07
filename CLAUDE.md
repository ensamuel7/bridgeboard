# BridgeBoard notes

Monorepo: `api/` (Savy app in Dex) and `web/` (React 19 + Vite + Tailwind 4, shadcn-style components on Radix). `docs/API.md` is the contract both sides build against; change it first.

## Conventions the owner asked for
- Models (`app/models/`) are the reads: struct, `fn query()`, `forward query()`, relationships, and named scopes for the queries the app asks for (`Task.forWeek`, `Board.active`, `Goal.withProgress()`, `Membership.of(user)`), called as `Task.findOrFail(id)`, `Task.where("board_id", boardId)`. Raw SQL lives here, never in controllers, with `:name` bindings and long queries as backtick strings laid out as SQL. A nullable column is an optional field (`dueOn: string?`). Raw SQL is written so Postgres, SQLite and MySQL all run it; a date, a week, days between or a filtered count is written with `savy/database/sql` expressions on a model query and read with `getAs(Shape {})`, as in `app/models/analytics.dx`. App code never imports dexqu and never reads through `DB`. Models have no side effects.
- Authorization lives on routes: `api.patch("/tasks/:task", ...).can("tasks.update")`, answered by `app/gates/membership.dx`. Controllers never check permissions.
- Repositories (`app/repositories/`, imported as `XRepository`) are the writes: each performs the write with the rules about the data (`response.abort...`, `validator.reject`), records it with `audit.record`, and dispatches the event, so the API, the MCP tools and the seeder all do the same. They take their own input structs (`TaskRepository.NewTask`), never a request struct, and the acting user last: `ColumnRepository.delete(column, by)`, `BoardRepository.archive(board, by)`.
- Services (`app/services/`, imported as `XService`) are reusable black boxes with no knowledge of a request: `NotificationService` (who hears about what, on which channels), `TwoFactorService` (secrets, codes, recovery codes).
- Controllers are input, validate, repository or service, output: validate the request struct, read route ids with `request.id(req, "task")`, map the input to the repository's struct, call one repository function (or a model read for a GET), shape with a resource, respond. Single-use helpers are private functions at the bottom of their controller.
- The actor is `by: User`, written last, everywhere: repositories, events (`BoardUpdated.dispatch(board, by)`), `history.record(task.id, kind: "moved", ..., by: by)` and `audit.record("board.created", team: board.teamId, subject: board.id, name: board.name, by: by)`, whose subject type is the action's first word.
- Resources are pure shape mapping with no queries; load relationships first (`with([...])`) or set them (`comment.author = me`).
- One step per line: get the data, then return it. Never `response.created(R.make(Service.create(...)))`.
- Events live in `app/events/`, one file per event with `name()` and `dispatch(...)`; `app/events/events.dx` maps each to its listeners, as `app/jobs/jobs.dx` does for jobs.
- Routes are one `register()` read top to bottom, sections as prefixes (`let task = api.prefix("/tasks/:task")`).
- Helpers live in `app/helpers/`, one name per job across the app: `dates.now()` and `dates.ago(seconds)` for timestamps, `dates.today()`, `dates.daysAgo(n)`, `dates.week(ahead: n)`, `dates.weekNamed("next")`, `dates.weekStarts(from, to)`, `dates.isDay(text)`, and `dates.startOf(day)` / `dates.endOf(day)` for a day range compared with timestamps (inclusive: 00:00:00 to 23:59:59). Search before adding one; never a second helper doing the same thing under another name. Framework strings go through Savy's `Str`.
- No app middleware unless the app needs its own: Savy's defaults already add the security headers, and throttling is on the routes.
- Named arguments where values would be ambiguous (`Task.firstOfEachColumn(board.id, perColumn: 50)`). Structs and constants at the top of a file. Multi-step writes go in `DB.transaction`.
- `json.of(value)` makes a `json.Value` of anything; `{}` is the empty object.
- No file-header comments.
- Web: side sheets rather than modals; every change of a task's column opens the confirmation sheet.

## Verifying
- `cd api && dex build main.dx` must build with no lint findings. `api/dex.mod` takes Savy from its published release. To work against a local Savy checkout, add `replace github.com/ensamuel7/savy => ../../Savy` to `api/dex.mod` and never commit it; once Savy releases the change, bump the `require` and drop the line.
- Smoke: migrate:fresh, `db:seed`, `serve` (it runs the queue workers and the schedule too), then exercise login, board, create (replay the same `clientId`), move with and without `confirmed`, a Viewer creating (403), an upload and byte-identical download, webhooks against a local receiver checking `X-BridgeBoard-Signature` (a local receiver needs `WEBHOOKS_ALLOW_PRIVATE=true` in `api/.env`).
- `pnpm typecheck && pnpm lint && pnpm test && pnpm build`. The deployed binary serves `web/dist` from `api/public` through `route.fallback`.

## Deploying to DexRail
The Dockerfile fetches dex and Savy by the versions in `Dockerfile` and `api/dex.mod`, dropping any `replace` line left in. One repo-built service from the root `Dockerfile`: main port 8000, an extra address `host/live 8080` for LiveThing with `LIVE_URL=wss://<host>/live`, a volume at `/app/storage`, env from `api/.env.example` with `APP_KEY`, `BROADCAST_SECRET`, `TRUSTED_PROXIES` (Traefik's pod network), the Postgres credentials (`DB_SSLMODE=require` for a database on another machine) and `SEED_DEMO=true` with `DEMO_MODE=true` for the public demo (`app/helpers/demo.dx` guards the seeded accounts and team in the repositories; `routes/console.dx` resets it daily and adds `demo:reset`).
