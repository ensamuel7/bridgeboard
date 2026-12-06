import { session } from "@/lib/session";
import type {
  AuditEntry,
  AuditFilters,
  SearchResults,
  BoardStatus,
  Analytics,
  Activity,
  Page,
  Sprint,
  ApiToken,
  Attachment,
  AuthResult,
  Board,
  Calendar,
  Column,
  Comment,
  Delivery,
  Goal,
  Id,
  Invitation,
  LoginResult,
  Member,
  NotificationList,
  PermissionInfo,
  Priority,
  Role,
  Tag,
  Task,
  TaskDetail,
  Team,
  User,
  Webhook,
  Week,
} from "@/lib/types";

export class ApiError extends Error {
  status: number;
  errors: Record<string, string[]>;
  body: Record<string, unknown>;

  constructor(status: number, body: Record<string, unknown>) {
    super(String(body.message ?? body.error ?? `Request failed with ${status}`));
    this.status = status;
    this.body = body;
    this.errors = (body.errors as Record<string, string[]>) ?? {};
  }

  get code(): string | undefined {
    return typeof this.body.code === "string" ? this.body.code : undefined;
  }

  field(name: string): string | undefined {
    return this.errors[name]?.[0];
  }
}

export class OfflineError extends Error {
  constructor() {
    super("You're offline. The change is saved and will sync when you're back.");
  }
}

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

const reachability = new Set<(reachable: boolean) => void>();

// Every request says whether the server answered, so the app can tell offline from back online without waiting for the browser.
export function watchReachability(listener: (reachable: boolean) => void) {
  reachability.add(listener);
  return () => reachability.delete(listener);
}

function reached(reachable: boolean) {
  reachability.forEach((listener) => listener(reachable));
}

// A proxy answering for an app that is down or restarting is not the app.
const unreachable = new Set([502, 503, 504]);

export async function probe(): Promise<boolean> {
  try {
    const response = await fetch("/api/config", { cache: "no-store" });
    const up = response.ok;
    reached(up);
    return up;
  } catch {
    reached(false);
    return false;
  }
}

interface RequestOptions {
  body?: unknown;
  raw?: BodyInit;
  contentType?: string;
}

async function request<T>(method: Method, path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  const token = session.token();

  if (token) headers.Authorization = `Bearer ${token}`;

  if (options.raw !== undefined) {
    headers["Content-Type"] = options.contentType || "application/octet-stream";
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  let response: Response;

  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: options.raw ?? (options.body === undefined ? undefined : JSON.stringify(options.body)),
    });
  } catch {
    reached(false);
    throw new OfflineError();
  }

  reached(!unreachable.has(response.status));

  if (unreachable.has(response.status)) throw new OfflineError();

  if (response.status === 401 && token) session.expire();

  if (response.status === 204) return undefined as T;

  const text = await response.text();
  let data: unknown = {};

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    // A proxy's error page, a 413 among them, is not JSON; the status still says what happened.
  }

  if (!response.ok) throw new ApiError(response.status, friendly(response, (data ?? {}) as Record<string, unknown>));

  return data as T;
}

// Status codes whose server wording is terse get a sentence that says what to do.
function friendly(response: Response, body: Record<string, unknown>): Record<string, unknown> {
  if (response.status === 413) return { ...body, message: "That file is too big. Attachments can be up to 20 MB." };

  if (response.status === 429) {
    const wait = Number(response.headers.get("Retry-After"));
    const when = wait > 0 ? (wait < 90 ? `in ${wait} seconds` : `in about ${Math.ceil(wait / 60)} minutes`) : "in a few minutes";
    return { ...body, message: `Too many attempts. Try again ${when}.` };
  }

  return body;
}

const get = <T>(path: string) => request<T>("GET", path);
const post = <T>(path: string, body?: unknown) => request<T>("POST", path, { body: body ?? {} });
const put = <T>(path: string, body: unknown) => request<T>("PUT", path, { body });
const patch = <T>(path: string, body: unknown) => request<T>("PATCH", path, { body });
const del = (path: string, body?: unknown) => request<void>("DELETE", path, { body });

export interface BoardInput {
  name: string;
  key: string;
  description?: string;
  color?: string;
  pointScale?: number[];
  allowCustomPoints?: boolean;
  weeklyCapacity?: number;
  goalIds?: Id[];
  status?: BoardStatus;
}

export interface ColumnInput {
  name?: string;
  color?: string;
  isDone?: boolean;
  requiresConfirmation?: boolean;
  wipLimit?: number | null;
}

export interface TaskInput {
  title: string;
  columnId?: Id;
  clientId?: string;
  description?: string;
  priority?: Priority;
  points?: number | null;
  dueOn?: string | null;
  sprintId?: Id | null;
  goalId?: Id | null;
  assigneeIds?: Id[];
  primaryId?: Id;
  tagIds?: Id[];
}

export type TaskChanges = Partial<Pick<TaskDetail, "title" | "description" | "priority" | "points" | "dueOn" | "sprintId" | "goalId">>;

export interface SprintInput {
  name: string;
  goal?: string;
  startsOn: string;
  endsOn: string;
}

export interface MoveInput {
  columnId: Id;
  position: number;
  confirmed?: boolean;
  note?: string;
}

export interface GoalInput {
  title?: string;
  description?: string;
  status?: Goal["status"];
  targetOn?: string | null;
  color?: string;
  boardIds?: Id[];
}

export const api = {
  auth: {
    register: (input: { name: string; email: string; password: string }) => post<AuthResult>("/auth/register", input),
    login: (input: { email: string; password: string }) => post<LoginResult>("/auth/login", input),
    challenge: (input: { challenge: string; code?: string; recoveryCode?: string }) => post<AuthResult>("/auth/two-factor-challenge", input),
    verifyEmail: (input: { email: string; token: string }) => post<{ message: string }>("/auth/verify-email", input),
    forgotPassword: (email: string) => post<{ message: string }>("/auth/forgot-password", { email }),
    resetPassword: (input: { email: string; token: string; password: string }) => post<{ message: string }>("/auth/reset-password", input),
    logout: () => post<void>("/auth/logout"),
  },

  me: {
    get: () => get<User>("/me"),
    update: (input: { name?: string; avatarColor?: string; notifyByEmail?: boolean }) => patch<User>("/me", input),
    notifications: () => get<NotificationList>("/me/notifications"),
    readNotification: (id: string) => post<void>(`/me/notifications/${encodeURIComponent(id)}/read`),
    readAllNotifications: () => post<void>("/me/notifications/read-all"),
    password: (input: { currentPassword: string; password: string }) => put<void>("/me/password", input),
    enableTwoFactor: () => post<{ secret: string; otpauthUrl: string }>("/me/two-factor"),
    confirmTwoFactor: (code: string) => post<{ recoveryCodes: string[] }>("/me/two-factor/confirm", { code }),
    disableTwoFactor: (input: { password: string; code: string }) => del("/me/two-factor", input),
    resendVerification: () => post<{ message: string }>("/me/verify-email/resend"),
    tokens: () => get<ApiToken[]>("/me/tokens"),
    createToken: (input: { name: string; abilities?: string[]; expiresInDays?: number }) => post<{ token: ApiToken; plainText: string }>("/me/tokens", input),
    revokeToken: (id: Id) => del(`/me/tokens/${id}`),
    week: (week: "this" | "next") => get<Week>(`/me/week?week=${week}`),
    invitations: () => get<Invitation[]>("/me/invitations"),
    accept: (token: string) => post<Team>(`/invitations/${encodeURIComponent(token)}/accept`),
  },

  teams: {
    list: () => get<Team[]>("/teams"),
    create: (name: string) => post<Team>("/teams", { name }),
    get: (team: Id) => get<Team>(`/teams/${team}`),
    update: (team: Id, name: string) => patch<Team>(`/teams/${team}`, { name }),
    remove: (team: Id) => del(`/teams/${team}`),
    members: (team: Id) => get<Member[]>(`/teams/${team}/members`),
    changeRole: (team: Id, user: Id, roleId: Id) => patch<Member>(`/teams/${team}/members/${user}`, { roleId }),
    removeMember: (team: Id, user: Id) => del(`/teams/${team}/members/${user}`),
    invitations: (team: Id) => get<Invitation[]>(`/teams/${team}/invitations`),
    invite: (team: Id, input: { email: string; roleId: Id }) => post<Invitation>(`/teams/${team}/invitations`, input),
    cancelInvitation: (id: Id) => del(`/invitations/${id}`),
    roles: (team: Id) => get<Role[]>(`/teams/${team}/roles`),
    createRole: (team: Id, input: { name: string; description?: string; permissions: string[] }) => post<Role>(`/teams/${team}/roles`, input),
    updateRole: (role: Id, input: { name?: string; description?: string; permissions?: string[] }) => patch<Role>(`/roles/${role}`, input),
    removeRole: (role: Id) => del(`/roles/${role}`),
    permissions: () => get<PermissionInfo[]>("/permissions"),
    calendar: (team: Id, from: string, to: string) => get<Calendar>(`/teams/${team}/calendar?from=${from}&to=${to}`),
    audit: (team: Id, page: number, f: AuditFilters) => {
      const q = new URLSearchParams({ page: String(page) });

      if (f.action) q.set("action", f.action);
      if (f.user) q.set("user", String(f.user));
      if (f.from) q.set("from", f.from);
      if (f.to) q.set("to", f.to);
      return get<Page<AuditEntry>>(`/teams/${team}/audit?${q}`);
    },
    search: (team: Id, q: string) => get<SearchResults>(`/teams/${team}/search?q=${encodeURIComponent(q)}`),
    analytics: (team: Id, range?: { from: string; to: string }) =>
      get<Analytics>(`/teams/${team}/analytics${range ? `?from=${range.from}&to=${range.to}` : ""}`),
  },

  boards: {
    list: (team: Id) => get<Board[]>(`/teams/${team}/boards`),
    archived: (team: Id) => get<Board[]>(`/teams/${team}/boards?archived=true`),
    restore: (board: Id) => post<Board>(`/boards/${board}/restore`),
    create: (team: Id, input: BoardInput) => post<Board>(`/teams/${team}/boards`, input),
    get: (board: Id) => get<Board>(`/boards/${board}`),
    update: (board: Id, input: Partial<BoardInput>) => patch<Board>(`/boards/${board}`, input),
    archive: (board: Id) => del(`/boards/${board}`),
    addColumn: (board: Id, input: ColumnInput & { name: string }) => post<Column>(`/boards/${board}/columns`, input),
    updateColumn: (column: Id, input: ColumnInput) => patch<Column>(`/columns/${column}`, input),
    removeColumn: (column: Id) => del(`/columns/${column}`),
    orderColumns: (board: Id, ids: Id[]) => put<Column[]>(`/boards/${board}/columns/order`, { ids }),
    columnTasks: (column: Id, page: number) => get<Page<Task>>(`/columns/${column}/tasks?page=${page}`),
  },

  tasks: {
    create: (board: Id, input: TaskInput) => post<Task>(`/boards/${board}/tasks`, input),
    get: (task: Id) => get<TaskDetail>(`/tasks/${task}`),
    update: (task: Id, changes: TaskChanges) => patch<Task>(`/tasks/${task}`, changes),
    move: (task: Id, input: MoveInput) => post<Task>(`/tasks/${task}/move`, input),
    assign: (task: Id, userIds: Id[], primaryId: Id | null) => put<Task>(`/tasks/${task}/assignees`, { userIds, primaryId }),
    tag: (task: Id, tagIds: Id[]) => put<Task>(`/tasks/${task}/tags`, { tagIds }),
    remove: (task: Id) => del(`/tasks/${task}`),
    comment: (task: Id, body: string, clientId?: string) => post<Comment>(`/tasks/${task}/comments`, { body, clientId }),
    removeComment: (comment: Id) => del(`/comments/${comment}`),
    upload: (task: Id, file: File) =>
      request<Attachment>("POST", `/tasks/${task}/attachments?name=${encodeURIComponent(file.name)}`, {
        raw: file,
        contentType: file.type,
      }),
    removeAttachment: (id: Id) => del(`/attachments/${id}`),
    activity: (task: Id, page: number) => get<Page<Activity>>(`/tasks/${task}/activity?page=${page}`),
  },

  sprints: {
    list: (team: Id) => get<Sprint[]>(`/teams/${team}/sprints`),
    create: (team: Id, input: SprintInput) => post<Sprint>(`/teams/${team}/sprints`, input),
    update: (sprint: Id, input: Partial<SprintInput>) => patch<Sprint>(`/sprints/${sprint}`, input),
    complete: (sprint: Id, moveTo: Id | null) => post<Sprint>(`/sprints/${sprint}/complete`, moveTo ? { moveTo } : {}),
    remove: (sprint: Id) => del(`/sprints/${sprint}`),
  },

  tags: {
    list: (team: Id) => get<Tag[]>(`/teams/${team}/tags`),
    create: (team: Id, input: { name: string; color: string }) => post<Tag>(`/teams/${team}/tags`, input),
    update: (tag: Id, input: { name?: string; color?: string }) => patch<Tag>(`/tags/${tag}`, input),
    remove: (tag: Id) => del(`/tags/${tag}`),
  },

  goals: {
    list: (team: Id) => get<Goal[]>(`/teams/${team}/goals`),
    create: (team: Id, input: GoalInput & { title: string }) => post<Goal>(`/teams/${team}/goals`, input),
    get: (goal: Id) => get<Goal>(`/goals/${goal}`),
    update: (goal: Id, input: GoalInput) => patch<Goal>(`/goals/${goal}`, input),
    remove: (goal: Id) => del(`/goals/${goal}`),
  },

  webhooks: {
    list: (team: Id) => get<Webhook[]>(`/teams/${team}/webhooks`),
    create: (team: Id, input: { url: string; events: string[] }) => post<Webhook>(`/teams/${team}/webhooks`, input),
    update: (id: Id, input: { url?: string; events?: string[]; isActive?: boolean }) => patch<Webhook>(`/webhooks/${id}`, input),
    remove: (id: Id) => del(`/webhooks/${id}`),
    deliveries: (id: Id) => get<Delivery[]>(`/webhooks/${id}/deliveries`),
    ping: (id: Id) => post<Delivery>(`/webhooks/${id}/ping`),
    rotateSecret: (id: Id) => post<Webhook>(`/webhooks/${id}/rotate-secret`),
  },
};

// Attachments are downloaded with the token, which a plain link cannot carry.
// Files need the token, which a plain <img> or link cannot send, so they are fetched as blobs.
export async function attachmentBlob(attachment: Pick<Attachment, "id">): Promise<Blob> {
  const response = await fetch(`/api/attachments/${attachment.id}/download`, {
    headers: { Authorization: `Bearer ${session.token() ?? ""}` },
  });

  if (!response.ok) throw new ApiError(response.status, { message: "The file could not be downloaded." });

  return response.blob();
}

export async function downloadAttachment(attachment: Attachment, blob?: Blob) {
  const url = URL.createObjectURL(blob ?? (await attachmentBlob(attachment)));
  const link = document.createElement("a");

  link.href = url;
  link.download = attachment.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
