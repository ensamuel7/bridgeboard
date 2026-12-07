# BridgeBoard

**Try it:** [the live demo](https://app-dexrail-bridgeboard.c0.dexrail.app), signed in as `demo@bridgeboard.app` / `bridgeboard`. It resets every day.

Plan a team's work on boards, weeks and goals. BridgeBoard is a small, fast alternative to Jira, and a showcase for [Savy](https://github.com/ensamuel7/savy), the first web framework built on [Dex](https://github.com/ensamuel7/dex).

Savy is a full-stack web framework built on most of Dex's standard library: routes with gates, controllers, models with their queries and relationships, repositories, migrations, queues, events, notifications and broadcasting, with Dex's syntax sugar on top. The API compiles to one native binary; the app is React.

- **Teams and people.** Invitations by email, roles that hold permissions (Owner, Admin, Member and Viewer to start, plus your own), two-factor sign-in with an authenticator app and recovery codes.
- **Boards.** Kanban columns with WIP limits; every change of status is confirmed and kept in the task's history with an optional note. Each board has its own key (`WEB-12`) and point scale.
- **Tasks.** Several owners with one primary, tags, priorities, points (from the board's scale, or any number if the board allows it), due dates, comments, file attachments up to 20 MB, and a full history of who changed what.
- **Planning.** Sprints across a team's boards, My week and next week, a calendar, and goals that boards and tasks roll up into, with progress by points.
- **Live and offline.** Changes appear on everyone's board at once, and the app keeps working offline, sending what you did when it is back.
- **Notifications** in the app, live, and by email if you want them.
- **Extend it** with signed webhooks and personal API tokens. The API is described in [docs/API.md](docs/API.md).
- **An MCP server** at `/api/mcp`, so an AI assistant such as Claude can list boards, search, create, update and move tasks and comment, with exactly the permissions of the token's user.

Live updates run on [LiveThing](https://livething.dev), created by [Gyen Abubakar Sadick](https://github.com/gyenabubakar). Thank you, Gyen.

[Emmanuel Sunday Akomaning](https://github.com/duixe) built many of the first-party libraries Savy uses under the hood, such as dexqu and the Redis client. Thank you, Sunday.

## Running it

You need dex 0.9.69, Node 24 with pnpm, and Postgres or SQLite.

```sh
pnpm install
createdb bridgeboard

cd api
cp .env.example .env            # set DB_USERNAME and DB_PASSWORD
dex build main.dx
./build/main key:generate
./build/main migrate
./build/main db:seed            # a demo team: sign in as demo@bridgeboard.app / bridgeboard
./build/main                    # the API on :8000, LiveThing on :8080, and the queue workers

cd .. && pnpm dev               # the app on :5173
```

**Tests:** `pnpm test` runs the web app's tests, and `cd api && dex test` runs the API suite through its routes, each file on its own SQLite database under `api/build/`, migrated and seeded with the demo team; the database in `.env` is never opened.

## Layout

```
api/                  the Savy app
  routes/             every route, with the permission it needs: .can("tasks.update")
  app/http/           controllers (input, validation, output) and resources (JSON shapes)
  app/models/         reading: models, their relationships and query scopes
  app/repositories/   writing: each change with its rules, audit line and event
  app/services/       reusable pieces: notifications, two-factor
  app/gates/          who may do what, asked by every route's .can()
  app/events/         one file per event, and events.dx: which listeners hear it
  database/           one migration per table, and the demo seeder
web/                  the React app: features/, components/ui/, lib/
docs/API.md           the HTTP API, live events and webhooks
Dockerfile            one image: the binary, the built app and the queue worker
```

## Deploying

`docker build -t bridgeboard .` makes one image that migrates on start, then serves the app and API on 8000 and LiveThing on 8080, with a queue worker beside them. Route `/live` to port 8080, keep `/app/storage` on a volume for attachments, and set `SEED_DEMO=true` to load the demo team once. `DEMO_MODE=true` makes it a public demo: the seeded accounts and team cannot be locked or changed, invitations are off, and it resets to the seed every day.

## License

BridgeBoard is created by [Enoch Sutherland](https://github.com/ensamuel7) and released under the [MIT License](LICENSE).
