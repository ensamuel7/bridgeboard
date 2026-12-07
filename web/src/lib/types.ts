export type Id = number;

export interface User {
  id: Id;
  name: string;
  email: string;
  avatarColor: string;
  twoFactorEnabled: boolean;
  notifyByEmail: boolean;
  emailVerified: boolean;
  currentTeamId: number | null;
  createdAt: string;
}

export type NotificationType = "TaskAssigned" | "TaskCommented" | "TaskMoved";

export interface AppNotification {
  id: string;
  type: NotificationType;
  data: { title: string; body: string; taskId: number; boardId: number };
  readAt: number;
  createdAt: number;
}

export interface NotificationList {
  unread: number;
  items: AppNotification[];
}

export interface RoleRef {
  id: Id;
  name: string;
}

export interface Team {
  id: Id;
  name: string;
  slug: string;
  ownerId: Id;
  role: RoleRef;
  permissions: string[];
  memberCount: number;
}

export interface Member {
  userId: Id;
  name: string;
  email: string;
  avatarColor: string;
  role: RoleRef;
  joinedAt: string;
}

export interface Role {
  id: Id;
  teamId: Id;
  name: string;
  description: string;
  permissions: string[];
  isSystem: boolean;
}

export interface PermissionInfo {
  name: string;
  description: string;
}

export interface Invitation {
  id: Id;
  teamId: Id;
  teamName: string;
  email: string;
  role: RoleRef;
  token: string;
  invitedBy: string;
  createdAt: string;
}

export interface ApiToken {
  id: Id;
  name: string;
  abilities: string[];
  lastUsedAt: string | number | null;
  expiresAt: number;
  createdAt: string | number;
}

export interface Column {
  id: Id;
  boardId: Id;
  name: string;
  color: string;
  position: number;
  isDone: boolean;
  requiresConfirmation: boolean;
  wipLimit: number | null;
  taskCount: number;
  totalPoints: number;
}

export type Priority = "low" | "medium" | "high" | "urgent";

export interface Assignee {
  userId: Id;
  name: string;
  avatarColor: string;
  isPrimary: boolean;
}

export interface Tag {
  id: Id;
  teamId: Id;
  name: string;
  color: string;
}

export interface Task {
  id: Id;
  boardId: Id;
  columnId: Id;
  number: number;
  key: string;
  title: string;
  priority: Priority;
  points: number | null;
  position: number;
  dueOn: string | null;
  sprintId: Id | null;
  goalId: Id | null;
  completedAt: string | null;
  createdBy: Id;
  createdAt: string;
  updatedAt: string;
  commentCount: number;
  attachmentCount: number;
  assignees: Assignee[];
  tags: Tag[];
}

export interface Person {
  id: Id;
  name: string;
  avatarColor?: string;
}

export interface Comment {
  id: Id;
  taskId: Id;
  body: string;
  createdAt: string;
  author: Person;
}

export interface Attachment {
  id: Id;
  taskId: Id;
  name: string;
  mime: string;
  size: number;
  createdAt: string;
  uploader: Person;
}

export type ActivityKind = "created" | "updated" | "moved" | "assigned" | "tagged" | "commented" | "attached";

export interface Activity {
  id: Id;
  kind: ActivityKind;
  field: string;
  before: string;
  after: string;
  note: string;
  createdAt: string;
  user: Person;
}

export interface TaskDetail extends Task {
  description: string;
  boardName: string;
  comments: Comment[];
  attachments: Attachment[];
}

export interface Page<T> {
  data: T[];
  currentPage: number;
  lastPage: number;
  total: number;
  perPage: number;
  nextPageUrl: string | null;
}

export type SprintStatus = "planned" | "active" | "completed";

export interface Sprint {
  id: Id;
  teamId: Id;
  name: string;
  goal: string;
  startsOn: string;
  endsOn: string;
  status: SprintStatus;
  completedAt: string | null;
  progress: { totalTasks: number; doneTasks: number; totalPoints: number; donePoints: number };
}

export type BoardStatus = "active" | "on_hold" | "completed";

export interface Board {
  id: Id;
  teamId: Id;
  key: string;
  name: string;
  description: string;
  color: string;
  pointScale: number[];
  allowCustomPoints: boolean;
  weeklyCapacity: number;
  goalIds: Id[];
  status: BoardStatus;
  archivedAt: string | null;
  openTasks: number;
  doneTasks: number;
  openPoints: number;
  columns?: Column[];
  tasks?: Task[];
  // Client-side: how many pages of each column's tasks are in tasks; the board itself brings page 1.
  loadedPages?: Record<number, number>;
  taskCount: number;
  createdAt: string;
}

export type GoalStatus = "on_track" | "at_risk" | "off_track" | "done";

export interface GoalProgress {
  totalTasks: number;
  doneTasks: number;
  totalPoints: number;
  donePoints: number;
  percent: number;
}

export interface Goal {
  id: Id;
  teamId: Id;
  title: string;
  description: string;
  status: GoalStatus;
  targetOn: string | null;
  color: string;
  ownerId: Id;
  boardIds: Id[];
  progress: GoalProgress;
  boards?: Board[];
  tasks?: Task[];
}

export interface Webhook {
  id: Id;
  teamId: Id;
  url: string;
  events: string[];
  isActive: boolean;
  createdAt: string;
  secret?: string;
}

export interface Delivery {
  id: Id;
  event: string;
  statusCode: number;
  durationMs: number;
  attempt: number;
  error: string;
  createdAt: string;
}

export interface Week {
  start: string;
  end: string;
  tasks: Task[];
  points: { planned: number; done: number };
}

export interface Calendar {
  tasks: Task[];
  goals: Goal[];
}

export interface AuthResult {
  token: string;
  user: User;
}

export interface TwoFactorRequired {
  twoFactor: true;
  challenge: string;
}

export type LoginResult = AuthResult | TwoFactorRequired;

export interface WeekCount {
  week: string;
  tasks: number;
  points: number;
}

export interface Bucket {
  label: string;
  tasks: number;
  points: number;
}

export interface Load {
  userId: Id;
  name: string;
  avatarColor: string;
  openTasks: number;
  openPoints: number;
}

export interface Duration {
  label: string;
  tasks: number;
  points: number;
  averageDays: number;
  longestDays: number;
}

export interface SlowTask {
  id: Id;
  key: string;
  title: string;
  board: string;
  days: number;
}

export interface Analytics {
  from: string;
  to: string;
  totals: { openTasks: number; openPoints: number; doneTasks: number; donePoints: number; createdTasks: number; overdue: number; cycleDays: number };
  velocity: WeekCount[];
  intake: WeekCount[];
  byPriority: Bucket[];
  workload: Load[];
  byBoard: Duration[];
  bySprint: Duration[];
  timeInColumn: Duration[];
  slowest: SlowTask[];
}

export interface SearchResults {
  boards: Board[];
  tasks: Task[];
  members: Member[];
  goals: Goal[];
  sprints: Sprint[];
}

export interface AuditEntry {
  id: Id;
  action: string;
  subjectType: string;
  subjectId: Id;
  subjectName: string;
  details: string;
  createdAt: string;
  user: Person;
}

export type AuditOrder = "newest" | "oldest";

export interface AuditFilters {
  action?: string;
  user?: Id;
  from?: string;
  to?: string;
}
