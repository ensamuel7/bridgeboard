import type { ReactNode } from "react";
import { NotificationBell } from "@/features/notifications/NotificationBell";

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  toolbar?: ReactNode;
}

export function PageHeader({ title, description, icon, actions, toolbar }: PageHeaderProps) {
  return (
    <header className="shrink-0 border-b bg-card">
      <div className="flex h-14 items-center gap-3 px-6">
        {icon ? <span className="flex shrink-0 items-center text-muted-foreground [&_svg]:size-4">{icon}</span> : null}
        <div className="flex min-w-0 flex-1 items-baseline gap-3">
          <h1 className="truncate text-[15px] font-semibold tracking-tight">{title}</h1>
          {description ? <p className="hidden truncate text-[13px] text-muted-foreground sm:block">{description}</p> : null}
        </div>
        <div className="flex items-center gap-1.5">
          {actions}
          <NotificationBell />
        </div>
      </div>
      {toolbar ? <div className="flex flex-wrap items-center gap-2 px-6 pb-3">{toolbar}</div> : null}
    </header>
  );
}
