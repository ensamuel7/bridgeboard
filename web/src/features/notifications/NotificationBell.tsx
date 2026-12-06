import { useState } from "react";
import { useNavigate } from "react-router";
import { ArrowRightLeft, Bell, CheckCheck, MessageSquare, UserPlus } from "lucide-react";
import { formatAgo } from "@/lib/dates";
import type { AppNotification, NotificationType } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import { clickable, OpenHint } from "@/components/OpenHint";
import { FormSheet } from "@/components/FormSheet";
import { taskLink, useMarkRead, useNotifications } from "@/features/notifications/hooks";

const icons: Record<NotificationType, typeof Bell> = {
  TaskAssigned: UserPlus,
  TaskCommented: MessageSquare,
  TaskMoved: ArrowRightLeft,
};

function Item({ n, onOpen, onRead }: { n: AppNotification; onOpen: () => void; onRead: () => void }) {
  const Icon = icons[n.type] ?? Bell;
  const unread = !n.readAt;

  return (
    <li className="group flex animate-enter gap-3 rounded-lg px-1 py-2.5 transition-colors hover:bg-muted/50">
      <span className={cn("mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full", unread ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground")}>
        <Icon className="size-4" />
      </span>
      <button onClick={onOpen} className={cn("flex min-w-0 flex-1 items-start gap-2 rounded-md text-left", clickable, "focus-visible:ring-offset-0")}>
        <span className="min-w-0 flex-1">
          <p className={cn("text-[13px]", unread ? "font-semibold" : "font-medium text-muted-foreground")}>{n.data.title}</p>
          {n.data.body ? <p className="line-clamp-2 text-[13px] text-muted-foreground">{n.data.body}</p> : null}
          <p className="mt-0.5 text-[11px] text-muted-foreground">{formatAgo(n.createdAt)}</p>
        </span>
        <OpenHint label="Open task" className="mt-0.5" />
      </button>
      {unread ? (
        <button onClick={onRead} className="mt-1 size-2.5 shrink-0 rounded-full bg-primary" aria-label="Mark as read" title="Mark as read" />
      ) : null}
    </li>
  );
}

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const { data } = useNotifications();
  const read = useMarkRead();
  const navigate = useNavigate();
  const unread = data?.unread ?? 0;
  const items = data?.items ?? [];

  const openItem = (n: AppNotification) => {
    if (!n.readAt) read.mutate(n.id);
    setOpen(false);
    navigate(taskLink(n.data));
  };

  return (
    <>
      <Button variant="ghost" size="icon" tooltip="Notifications" className="relative" onClick={() => setOpen(true)} aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}>
        <Bell />
        {unread > 0 ? (
          <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose px-1 text-[10px] font-semibold text-white tabular">
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
      </Button>
      <FormSheet
        open={open}
        onOpenChange={setOpen}
        title="Notifications"
        description={unread ? `${unread} unread` : "You're all caught up"}
        footer={
          unread > 0 ? (
            <Button variant="outline" size="sm" onClick={() => read.mutate(null)}>
              <CheckCheck /> Mark all as read
            </Button>
          ) : undefined
        }
      >
        {items.length === 0 ? (
          <EmptyState icon={Bell} title="Nothing yet" description="You'll hear here when you're assigned a task, someone comments on yours or one of your tasks moves." />
        ) : (
          <ul className="divide-y">
            {items.map((n) => (
              <Item key={n.id} n={n} onOpen={() => openItem(n)} onRead={() => read.mutate(n.id)} />
            ))}
          </ul>
        )}
      </FormSheet>
    </>
  );
}
