# BridgeBoard

Plan a team's work on boards, weeks and goals. BridgeBoard is a small, fast alternative to Jira: the API is one native binary written in [Dex](https://github.com/ensamuel7/dex) with the [Savy](https://github.com/ensamuel7/savy) framework, and the app is React.

- **Teams and people.** Invitations by email, roles that hold permissions (Owner, Admin, Member and Viewer to start, plus your own), two-factor sign-in with an authenticator app and recovery codes.
- **Boards.** Kanban columns with WIP limits; every change of status is confirmed and kept in the task's history with an optional note. Each board has its own key (`WEB-12`) and point scale.
- **Tasks.** Several owners with one primary, tags, priorities, points (from the board's scale, or any number if the board allows it), due dates, comments, file attachments up to 20 MB, and a full history of who changed what.
- **Planning.** Sprints across a team's boards, My week and next week, a calendar, and goals that boards and tasks roll up into, with progress by points.
- **Live and offline.** Changes appear on everyone's board at once, and the app keeps working offline, sending what you did when it is back.
- **Notifications** in the app, live, and by email if you want them.
- **Extend it** with signed webhooks and personal API tokens. The API is described in [docs/API.md](docs/API.md).

Live updates run on [LiveThing](https://livething.dev), created by [Gyen Abubakar Sadick](https://github.com/gyenabubakar). Thank you, Gyen.

## Running it

You need dex 0.9.62, Node 24 with pnpm, and Postgres.

```sh
pnpm install
createdb bridgeboard

cd api
cp .env.example .env            # set DB_USERNAME and DB_PASSWORD
dex build main.dx
./build/main key:generate
./build/main migrate
./build/main db:seed            # a demo team: sign in as demo@bridgeboard.app / bridgeboard
./build/main                    # the API on :8000, LiveThing on :8080
./build/main queue:work         # in another terminal: webhooks and notifications

cd .. && pnpm dev               # the app on :5173
```

## Layout

```
api/                  the Savy app: routes, controllers, models, migrations
  app/gates/          who may do what, asked by every route's .can()
  app/events/         one file per event, and events.dx: which listeners hear it
  app/services/       work shared by more than one caller: tasks, teams, boards, goals, notifications
web/                  the React app: features/, components/ui/, lib/
docs/API.md           the HTTP API, live events and webhooks
Dockerfile            one image: the binary, the built app and the queue worker
```

## Deploying

`docker build -t bridgeboard .` makes one image that migrates on start, then serves the app and API on 8000 and LiveThing on 8080, with a queue worker beside them. Route `/live` to port 8080, keep `/app/storage` on a volume for attachments, and set `SEED_DEMO=true` to load the demo team once.

## License

BridgeBoard is created by [Enoch Sutherland](https://github.com/ensamuel7) and released under the [MIT License](LICENSE).
