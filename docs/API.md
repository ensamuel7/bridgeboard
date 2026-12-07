# BridgeBoard API

Every route is under `/api`. Bodies are JSON unless noted. Send the token from sign-in as `Authorization: Bearer <token>`; personal API tokens from Settings work the same way.

Errors:

| Status | Body |
|---|---|
| 401 | `{ "error": "Unauthenticated" }` |
| 403, 404, 409 | `{ "message": "..." }`; a 409 from a move also carries `"code"` |
| 413 | a body over 1 MB (`APP_MAX_BODY`); attachments may be up to 20 MB |
| 422 | `{ "message": "...", "errors": { "field": ["..."] } }` |
| 429 | `{ "message": "..." }` with `Retry-After`; each signed-in user has their own budget, anyone else their address's |

Dates are `YYYY-MM-DD`; timestamps are `YYYY-MM-DD HH:MM:SS` in UTC. A `from`/`to` range takes in both days whole, from 00:00:00 on `from` to 23:59:59 on `to`.

## Config

`GET /api/config` (no token) answers `{ name, liveUrl, demo, demoAccounts }`. `liveUrl` is where the browser connects for live updates, `LIVE_URL` when set, otherwise this host on the broadcasting port over `wss` when the request came over https through a trusted proxy. `demo` is true when the server runs as the public demo, and `demoAccounts` then lists the seeded accounts (empty otherwise).

## Demo mode

With `DEMO_MODE=true` the server is the public demo, and anyone may sign in with the seeded accounts. So nobody can lock the others out, these answer 403 `{ "message": "This is the public demo, so this is switched off." }`:

- a seeded account changing its password (`PUT /me/password`) or resetting it (`POST /auth/reset-password`), or turning two-factor on or off (`POST /me/two-factor`, `POST /me/two-factor/confirm`, `DELETE /me/two-factor`);
- changing a seeded account's role or removing it from a team (`PATCH`/`DELETE /teams/:team/members/:user`);
- renaming or deleting the seeded team, the one a seeded account owns (`PATCH`/`DELETE /teams/:team`);
- sending any invitation (`POST /teams/:team/invitations`), since the demo sends no mail.

Everything else works as usual. Every day at 04:00 (server time) the demo is reset: the stored attachments are deleted, the database is migrated fresh and seeded again, the caches are emptied and everyone is signed out. `./build/main demo:reset` does the same by hand, and only with `DEMO_MODE=true`.

## Audit log

`GET /teams/:team/audit?page=&action=&user=&from=&to=&order=` (needs `audit.view`, which Owners and Admins hold) answers a page of `{ id, action, subjectType, subjectId, subjectName, details, createdAt, user: { id, name, avatarColor } }`, newest first (`order=oldest` for oldest first), 30 a page; a filter that is not valid answers 422 with errors by field. The subject's name is kept, so a deleted board or task still reads. Actions: `webhook.secret_rotated`, `team.renamed`, `member.joined`, `member.role_changed`, `member.removed`, `invitation.sent`, `invitation.revoked`, `role.created`, `role.updated`, `role.deleted`, `board.created`, `board.status_changed`, `board.archived`, `board.restored`, `column.deleted`, `task.deleted`, `sprint.created`, `sprint.completed`, `sprint.deleted`, `goal.created`, `goal.deleted`, `tag.deleted`, `webhook.created`, `webhook.deleted`.

## Search

`GET /teams/:team/search?q=` (two characters or more) answers `{ boards, tasks, members, goals, sprints }`, a few of each whose name matches; a task key such as `WEB-12` finds that task.

## Analytics

`GET /teams/:team/analytics?from=&to=` (real dates, a range of two years at most, else 422; 20 requests a minute; the last eight weeks by default) answers `{ from, to, totals, velocity: Week[], intake: Week[], byPriority: Bucket[], byBoard: Duration[], bySprint: Duration[], timeInColumn: Duration[], slowest: SlowTask[], workload: Load[] }`:
- `totals { openTasks, openPoints, doneTasks, donePoints, createdTasks, overdue, cycleDays }`: work done and created in the range; open counts and `overdue` are as of now; `cycleDays` is the average from created to done for work finished in the range.
- `Week { week, tasks, points }`, oldest first, one per week of the range with `week` its Monday (`YYYY-MM-DD`): velocity counts tasks completed, intake tasks created.
- Days (`cycleDays`, `averageDays`, `longestDays`, `days`) are rounded to two decimal places.
- `Bucket { label, tasks, points }` counts open work by priority.
- `Duration { label, tasks, points, averageDays, longestDays }`: work finished in the range per board or per sprint overlapping it, and how long it took; for `timeInColumn`, the average days tasks spend in each column, from the history of moves.
- `SlowTask { id, key, title, board, days }`: the ten tasks finished in the range that took longest.
- `Load { userId, name, avatarColor, openTasks, openPoints }`: each member's open work, most loaded first.

## Auth

| Method | Path | Body | Answer |
|---|---|---|---|
| POST | `/auth/register` | `name, email, password` | `{ token, user }`; 422 `errors.email` when the address is taken in any case. Emails a link to `/verify-email?email=&token=` that works for a day |
| POST | `/auth/login` | `email, password` | `{ token, user }`, or `{ twoFactor: true, challenge }` |
| POST | `/auth/two-factor-challenge` | `challenge`, and `code` or `recoveryCode` | `{ token, user }`. A code works once; five wrong codes in 15 minutes answer 429 for that account, across sign-ins |
| POST | `/auth/logout` | | 204 |
| POST | `/auth/forgot-password` | `email` | `{ message }`, the same whether or not the address has an account; emails a link to `/reset-password?email=&token=` that works for an hour |
| POST | `/auth/reset-password` | `email, token, password` | `{ message }`; signs the account out everywhere. 422 with `errors.token` when the link is invalid or expired |
| POST | `/auth/verify-email` | `email, token` (from the link) | `{ message }`; the address is verified and the link used up. 422 with `errors.token` when the link is invalid, used or over a day old |

## Me

| Method | Path | Body | Answer |
|---|---|---|---|
| GET | `/me` | | `User` |
| PATCH | `/me` | `name?, avatarColor?, notifyByEmail?` | `User` |
| PUT | `/me/team` | `{ teamId }`: the team the next sign-in opens | 204 |
| PUT | `/me/password` | `currentPassword, password` | 204; every other session and token is signed out. Five wrong passwords in 5 minutes answer 429 (shared with turning two-factor off) |
| POST | `/me/two-factor` | | `{ secret, otpauthUrl }`, not yet on |
| POST | `/me/two-factor/confirm` | `code` | `{ recoveryCodes: string[] }` |
| DELETE | `/me/two-factor` | `password, code` (a current code from the app) | 204 |
| GET | `/me/tokens` | | `ApiToken[]` |
| POST | `/me/tokens` | `name, abilities?: string[]` (`write` adds writing; every token reads), `expiresInDays?` (1 to 3650; otherwise until revoked) | `{ token: ApiToken, plainText }`; the name `BridgeBoard web` is kept for browser sign-ins (422) |
| DELETE | `/me/tokens/:id` | | 204; its live connections close |
| POST | `/me/verify-email/resend` | | `{ message }`, a new link emailed; 409 when already verified, 429 after three in 10 minutes |
| GET | `/me/week?week=this\|next&team=:id` | team narrows it to that team (all teams without it) | `{ start, end, tasks: Task[], points: { planned, done } }` |
| GET | `/me/invitations` | | `Invitation[]`; empty until the user's email is verified |
| POST | `/invitations/:token/accept` | | `Team`; 403 until the user's email is verified |
| POST | `/invitations/:token/decline` | | 204; 403 until the user's email is verified |
| GET | `/me/notifications` | | `{ unread, items: Notification[] }`, newest 50 |
| POST | `/me/notifications/:id/read` | | 204 |
| POST | `/me/notifications/read-all` | | 204 |

## Teams, members and roles

| Method | Path | Body | Answer |
|---|---|---|---|
| GET | `/teams` | | `Team[]` |
| POST | `/teams` | `name` | `Team` |
| GET | `/teams/:team` | | `Team` |
| PATCH | `/teams/:team` | `name` | `Team` |
| DELETE | `/teams/:team` | | 204 |
| GET | `/teams/:team/members` | | `Member[]` |
| PATCH | `/teams/:team/members/:user` | `roleId` | `Member` |
| DELETE | `/teams/:team/members/:user` | | 204 |
| GET | `/teams/:team/invitations` | | `Invitation[]` |
| POST | `/teams/:team/invitations` | `email, roleId` | `Invitation` |
| DELETE | `/teams/:team/invitations/:invitation` | | 204 |
| GET | `/permissions` | | `{ name, description }[]` |
| GET | `/teams/:team/roles` | | `Role[]` |
| POST | `/teams/:team/roles` | `name, description?, permissions` | `Role` |
| PATCH | `/roles/:role` | `name?, description?, permissions?` | `Role` |
| DELETE | `/roles/:role` | | 204 |

Nobody hands out more than they hold: a role created or edited, an invitation and a role change may grant only what the caller's own permissions cover, and only the team's owner grants `*` or gives the Owner role (403). Only the owner changes a role they hold, or changes or removes a member who can do something they cannot. A removed member loses access at once and is taken off the team's live channels.

Permissions: `team.manage`, `members.manage`, `roles.manage`, `boards.create`, `boards.manage`, `tasks.create`, `tasks.update`, `tasks.move`, `tasks.delete`, `comments.create`, `tags.manage`, `goals.manage`, `sprints.manage`, `webhooks.manage`, `audit.view`. A role may hold `*` or `tasks.*`. Every team starts with Owner (`*`), Admin, Member and Viewer; the system roles cannot be deleted.

## Boards and columns

| Method | Path | Body | Answer |
|---|---|---|---|
| GET | `/teams/:team/boards?archived=` | | `Board[]` (no tasks); `archived=true` lists the archived ones |
| POST | `/teams/:team/boards` | `name, key, description?, color?, pointScale?, allowCustomPoints?, weeklyCapacity?` | `Board` |
| GET | `/boards/:board` | | `Board` with `columns` and the first 50 `tasks` of each column |
| PATCH | `/boards/:board` | any of the create fields, `status?` (`active`, `on_hold` or `completed`), `goalIds?` | `Board` |
| DELETE | `/boards/:board` | | 204 (archives) |
| POST | `/boards/:board/restore` | | `Board`, no longer archived |
| POST | `/boards/:board/columns` | `name, color?, isDone?, requiresConfirmation?, wipLimit?` | `Column` |
| GET | `/columns/:column/tasks?page=` | | the column's tasks in order, 50 a page: `{ data, currentPage, lastPage, total, ... }` |
| PATCH | `/columns/:column` | same fields | `Column` |
| DELETE | `/columns/:column` | | 204; refused with 409 while it holds tasks |
| PUT | `/boards/:board/columns/order` | `ids: number[]` | `Column[]` |

New boards get four columns: To do, In progress, Review (needs confirmation) and Done.

## Tasks

| Method | Path | Body | Answer |
|---|---|---|---|
| POST | `/boards/:board/tasks` | `title, columnId?, clientId?, description?, priority?, points?, dueOn?, sprintId?, goalId?, assigneeIds?, primaryId?, tagIds?` | `Task`, 201; 200 with the same task when the same user sent that `clientId` on this board before |
| GET | `/tasks/:task` | | `TaskDetail` |
| PATCH | `/tasks/:task` | any of `title, description, priority, points, dueOn, sprintId, goalId` (null clears) | `Task`; 422 for a sprint or goal that is not the team's |
| POST | `/tasks/:task/move` | `columnId, position, confirmed?, note?` | `Task`; 422 `errors.columnId` when the column is not on the task's board; 409 `{ code: "confirmation_required", column }` when the column asks for confirmation and `confirmed` is not true (the web app confirms every change of column) |
| PUT | `/tasks/:task/assignees` | `userIds, primaryId` | `Task` |
| PUT | `/tasks/:task/tags` | `tagIds` | `Task` |
| DELETE | `/tasks/:task` | | 204 |
| GET | `/tasks/:task/activity?page=` | | a page of `Activity`, newest first, 20 a page: `{ data, currentPage, lastPage, total, perPage, nextPageUrl, ... }` |
| POST | `/tasks/:task/comments` | `body, clientId?` | `Comment`; 200 with the same comment when the same user sent that `clientId` on this task before |
| DELETE | `/comments/:comment` | | 204 |
| POST | `/tasks/:task/attachments?name=<file name>` | the file itself as the body, its type as `Content-Type` | `Attachment`, 201; 413 over 20 MB |
| GET | `/attachments/:id/download` | | the file |
| DELETE | `/attachments/:id` | | 204 |

`position` is a number; a task sits between neighbours by taking the midpoint of theirs, so a move writes one row. `priority` is `low`, `medium`, `high` or `urgent`. `points` must be in the board's `pointScale` unless the board has `allowCustomPoints`, when any whole number from 1 to 1000 goes. A task is in at most one sprint; `dueOn` is its deadline.

## Sprints

| Method | Path | Body | Answer |
|---|---|---|---|
| GET | `/teams/:team/sprints` | | `Sprint[]`, by start date |
| POST | `/teams/:team/sprints` | `name, goal?, startsOn, endsOn` | `Sprint` |
| PATCH | `/sprints/:sprint` | same fields | `Sprint` |
| POST | `/sprints/:sprint/complete` | `moveTo?` (a sprint id; otherwise unfinished tasks go back to the backlog) | `Sprint` |
| DELETE | `/sprints/:sprint` | | 204; its tasks go back to the backlog |

A sprint belongs to the team, across its boards. `status` is `planned` before it starts, `active` from its start until completed, and `completed`. My week lists the user's tasks due that week and those in a sprint running through it.

## Tags, goals and calendar

| Method | Path | Body | Answer |
|---|---|---|---|
| GET | `/teams/:team/tags` | | `Tag[]` |
| POST | `/teams/:team/tags` | `name, color` | `Tag` |
| PATCH | `/tags/:tag` | `name?, color?` | `Tag` |
| DELETE | `/tags/:tag` | | 204 |
| GET | `/teams/:team/goals` | | `Goal[]` |
| POST | `/teams/:team/goals` | `title, description?, status?, targetOn?, color?, boardIds?` | `Goal` |
| GET | `/goals/:goal` | | `Goal` with `boards` and `tasks` |
| PATCH | `/goals/:goal` | same fields | `Goal` |
| DELETE | `/goals/:goal` | | 204 |
| GET | `/teams/:team/calendar?from=&to=` | | `{ tasks: Task[], goals: Goal[] }`: tasks due, and goals ending, in the range (this month by default; 422 for a date that is not real, a range that ends before it starts, or one over 366 days) |

A goal's `status` is `on_track`, `at_risk`, `off_track` or `done`. Its progress counts the tasks linked to it directly and every task on its boards.

## Webhooks

| Method | Path | Body | Answer |
|---|---|---|---|
| GET | `/teams/:team/webhooks` | | `Webhook[]` |
| POST | `/teams/:team/webhooks` | `url, events` | `Webhook` with `secret`, shown this once |
| PATCH | `/webhooks/:id` | `url?, events?, isActive?` | `Webhook` |
| DELETE | `/webhooks/:id` | | 204 |
| GET | `/webhooks/:id/deliveries` | | `Delivery[]`, newest 50 |
| POST | `/webhooks/:id/ping` | | `Delivery` |
| POST | `/webhooks/:id/rotate-secret` | | `Webhook` with the new `secret`, shown this once; the old one stops signing at once |

A webhook's `url` must reach a public internet address: loopback, private, link-local, carrier-grade NAT, unique-local and multicast addresses, `localhost` and names such as `*.internal`, `*.svc` or a name with no dot are refused with 422 `errors.url`, and checked again, and the request pinned to the checked address, when each delivery is sent (`WEBHOOKS_ALLOW_PRIVATE=true` lifts this for local development).

Events: `task.created`, `task.updated`, `task.moved`, `task.deleted`, `comment.created`, `goal.updated`, or `*`. Each delivery is a POST of `{ id, event, teamId, data, sentAt }` with headers `X-BridgeBoard-Event`, `X-BridgeBoard-Delivery`, `X-BridgeBoard-Timestamp` (unix seconds) and `X-BridgeBoard-Signature: sha256=<hex HMAC-SHA256 of "<timestamp>.<body>" under the secret>`; a receiver should check the signature with a constant-time comparison and refuse a timestamp more than a few minutes old. A delivery that fails is tried again three times. A delivery's `error` is our own short reason (`Answered 404`, `Could not connect`, `Refused: not a public address`); the receiver's response body is never kept.

## MCP

`POST /api/mcp` makes BridgeBoard an MCP server over HTTP: JSON-RPC 2.0, protocol `2025-06-18`, signed in with a personal API token that can write. Tools: `list_teams`, `list_boards`, `get_board`, `search_tasks`, `get_task`, `create_task`, `update_task`, `move_task`, `add_comment` and `my_week`, each with exactly the permissions its user has in the app. For Claude Code:

```sh
claude mcp add --transport http bridgeboard https://<host>/api/mcp --header "Authorization: Bearer <token>"
```

## Live updates

The server speaks [LiveThing](https://livething.dev)'s protocol at `/live` (or `VITE_LIVE_URL` in development), for `@livething/client`, authenticated with the same token. Subscribe to `private-boards.<id>` for `task.created`, `task.updated`, `task.moved`, `task.deleted` and `board.updated`, each `{ actorId, data }` so a client can skip its own changes. Subscribe to `private-teams.<id>` for `goal.updated`, `sprint.updated` and `board.updated` (the board list), and comments arrive on the board channel as `comment.created`. Subscribe to `private-users.<id>` for `notification.created`, `{ id, type, title, body, taskId, boardId }`. A member removed from a team, or a team deleted, gets `__kicked__` `{ reason: "removed" | "team-deleted" }` for each of its channels; a revoked token's, or a password change's other sessions', connections are closed.

## Notifications

A user hears when they are assigned a task, and when a task they own moves or gets a comment: always in the app and live, and by email while `notifyByEmail` is on. Nobody hears about their own change.

## Shapes

```ts
User       { id, name, email, avatarColor, notifyByEmail, twoFactorEnabled, emailVerified, createdAt }
Team       { id, name, slug, ownerId, role: { id, name }, permissions: string[], memberCount }
Member     { userId, name, email, avatarColor, role: { id, name }, joinedAt }
Role       { id, teamId, name, description, permissions: string[], isSystem }
Invitation { id, teamId, teamName, email, role: { id, name }, token, invitedBy, createdAt }
ApiToken   { id, name, abilities: string[], lastUsedAt, expiresAt, createdAt }   (expiresAt: unix seconds, 0 for never)
Board      { id, teamId, key, name, description, color, status: active|on_hold|completed, archivedAt, openTasks, doneTasks, openPoints,
             pointScale: number[], allowCustomPoints, weeklyCapacity,
             goalIds: number[], columns?: Column[], tasks?: Task[], taskCount, createdAt }
Column     { id, boardId, name, color, position, isDone, requiresConfirmation, wipLimit, taskCount, totalPoints }
Task       { id, boardId, columnId, number, key, title, priority, points, position, dueOn, sprintId,
             goalId, completedAt, createdBy, createdAt, updatedAt, commentCount, attachmentCount,
             assignees: { userId, name, avatarColor, isPrimary }[], tags: Tag[] }
TaskDetail Task & { description, boardName, comments: Comment[], attachments: Attachment[] }   (history: GET /tasks/:task/activity)
Sprint     { id, teamId, name, goal, startsOn, endsOn, status, completedAt, progress: Progress }
Comment    { id, taskId, body, createdAt, author: { id, name, avatarColor } }
Attachment { id, taskId, name, mime, size, createdAt, uploader: { id, name } }
Activity   { id, kind, field, before, after, note, createdAt, user: { id, name, avatarColor } }
Tag        { id, teamId, name, color }
Goal       { id, teamId, title, description, status, targetOn, color, ownerId, boardIds: number[], progress: Progress }
Progress   { totalTasks, doneTasks, totalPoints, donePoints, percent }   (percent of points when the tasks are estimated, else of tasks)
Webhook    { id, teamId, url, events: string[], isActive, createdAt, secret? }
Delivery   { id, event, statusCode, durationMs, attempt, error, createdAt }
Notification { id, type: "TaskAssigned" | "TaskCommented" | "TaskMoved", data: { title, body, taskId, boardId }, readAt, createdAt }
```

`Activity.kind` is one of `created`, `updated`, `moved`, `assigned`, `tagged`, `commented`, `attached`. `field` is the task field changed (`title`, `dueOn`, `sprintId`, …), or `column`, `assignees`, `tags` or `attachment`; `before` and `after` are display text, and a confirmed move keeps its `note`. `readAt` and `createdAt` on a notification are unix seconds, `readAt` 0 while unread.
