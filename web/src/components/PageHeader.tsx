import { Fragment, type ReactNode } from "react";
import { Link } from "react-router";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDocumentTitle } from "@/lib/useDocumentTitle";
import { NotificationBell } from "@/features/notifications/NotificationBell";
import { SearchButton } from "@/features/search/SearchButton";
import { useCurrentTeam } from "@/features/teams/useCurrentTeam";

export interface Crumb {
  label: string;
  to: string;
}

interface PageHeaderProps {
  title: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  actions?: ReactNode;
  toolbar?: ReactNode;
  // The pages between the team and this one; the title is never a link.
  crumbs?: Crumb[];
  // The browser tab's name, for a title that is not plain text.
  pageTitle?: string;
}

function Trail({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <>
      {crumbs.map((crumb, i) => (
        <Fragment key={crumb.to}>
          <Link
            to={crumb.to}
            className={cn(
              "max-w-40 shrink-0 truncate text-[13px] text-muted-foreground transition-colors hover:text-foreground",
              i < crumbs.length - 1 && "hidden sm:inline",
            )}
          >
            {crumb.label}
          </Link>
          <ChevronRight className={cn("size-3.5 shrink-0 text-muted-foreground/50", i < crumbs.length - 1 && "hidden sm:inline")} />
        </Fragment>
      ))}
    </>
  );
}

export function PageHeader({ title, description, icon, actions, toolbar, crumbs = [], pageTitle }: PageHeaderProps) {
  const { team } = useCurrentTeam();
  useDocumentTitle(pageTitle ?? (typeof title === "string" ? title : undefined));
  const trail = team ? [{ label: team.name, to: "/week" }, ...crumbs] : crumbs;

  return (
    <header className="shrink-0 border-b bg-card">
      <div className="flex h-14 items-center gap-3 px-4 sm:px-6">
        {icon ? <span className="hidden shrink-0 items-center text-muted-foreground sm:flex [&_svg]:size-4">{icon}</span> : null}
        <nav aria-label="Breadcrumb" className="flex min-w-0 flex-1 items-center gap-1.5">
          <Trail crumbs={trail} />
          <h1 aria-current="page" className="min-w-0 truncate text-[15px] font-semibold tracking-tight">
            {title}
          </h1>
          {description ? <p className="ml-2 hidden min-w-0 truncate text-[13px] text-muted-foreground lg:block">{description}</p> : null}
        </nav>
        <div className="flex shrink-0 items-center gap-1.5">
          {actions}
          <SearchButton />
          <NotificationBell />
        </div>
      </div>
      {toolbar ? <div className="scrollbar-thin flex items-center gap-2 overflow-x-auto px-4 pb-3 sm:flex-wrap sm:px-6">{toolbar}</div> : null}
    </header>
  );
}
