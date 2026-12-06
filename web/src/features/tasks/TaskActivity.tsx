import { ArrowRight, MessageSquare, Paperclip, Pencil, Plus, Tag, Users } from "lucide-react";
import { formatAgo } from "@/lib/dates";
import type { Activity, ActivityKind } from "@/lib/types";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/Spinner";
import { useActivity } from "@/features/tasks/hooks";

const icons: Record<ActivityKind, typeof Plus> = {
  created: Plus,
  updated: Pencil,
  moved: ArrowRight,
  assigned: Users,
  tagged: Tag,
  commented: MessageSquare,
  attached: Paperclip,
};

const fieldNames: Record<string, string> = {
  title: "the title",
  description: "the description",
  priority: "the priority",
  points: "the points",
  dueOn: "the due date",
  goalId: "the goal",
  sprintId: "the sprint",
};

function describe(a: Activity) {
  switch (a.kind) {
    case "created":
      return <>created the task</>;
    case "moved":
      return (
        <>
          moved it from <b className="font-medium">{a.before || "nowhere"}</b> to <b className="font-medium">{a.after}</b>
        </>
      );
    case "updated":
      if (a.field === "description") return <>changed {fieldNames[a.field]}</>;
      if (!a.after) return <>cleared {fieldNames[a.field] ?? a.field}</>;
      return (
        <>
          set {fieldNames[a.field] ?? a.field} to <b className="font-medium">{a.after}</b>
        </>
      );
    case "assigned":
      return <>changed the owners{a.after ? <> to <b className="font-medium">{a.after}</b></> : null}</>;
    case "tagged":
      return <>changed the tags{a.after ? <> to <b className="font-medium">{a.after}</b></> : null}</>;
    case "commented":
      return <>commented</>;
    case "attached":
      return <>attached <b className="font-medium">{a.after}</b></>;
  }
}

export function TaskActivity({ taskId }: { taskId: number }) {
  const history = useActivity(taskId);
  const activity = history.data?.pages.flatMap((p) => p.data) ?? [];
  const total = history.data?.pages[0]?.total ?? 0;

  if (history.isLoading) return <Spinner />;
  if (activity.length === 0) return <p className="text-[13px] text-muted-foreground">No history yet.</p>;

  return (
    <div className="space-y-4">
      <ActivityList activity={activity} />
      {history.hasNextPage ? (
        <Button variant="ghost" size="sm" disabled={history.isFetchingNextPage} onClick={() => void history.fetchNextPage()}>
          {history.isFetchingNextPage ? "Loading…" : `Show older (${total - activity.length} more)`}
        </Button>
      ) : null}
    </div>
  );
}

function ActivityList({ activity }: { activity: Activity[] }) {
  return (
    <ol className="relative space-y-3 border-l pl-4">
      {activity.map((a) => {
        const Icon = icons[a.kind] ?? Pencil;

        return (
          <li key={a.id} className="relative animate-enter text-[13px]">
            <span className="absolute top-0.5 -left-[25px] flex size-[18px] items-center justify-center rounded-full border bg-card">
              <Icon className="size-2.5 text-muted-foreground" />
            </span>
            <p className="flex flex-wrap items-center gap-1.5">
              <Avatar name={a.user.name} color={a.user.avatarColor} size="xs" />
              <span className="font-medium">{a.user.name}</span>
              <span className="text-muted-foreground">{describe(a)}</span>
              <span className="text-xs text-muted-foreground">{formatAgo(a.createdAt)}</span>
            </p>
            {a.note ? <p className="mt-1 rounded-md border-l-2 border-saffron bg-saffron-soft/60 px-2 py-1 text-xs">{a.note}</p> : null}
          </li>
        );
      })}
    </ol>
  );
}
