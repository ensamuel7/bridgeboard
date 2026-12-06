import { NavLink, useNavigate } from "react-router";
import { CalendarDays, CalendarRange, Goal, KanbanSquare, LogOut, Moon, Settings, Sun, Timer, Users } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "@/lib/api";
import { closeLive } from "@/lib/live";
import { session } from "@/lib/session";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useTheme } from "@/components/theme";
import { useMe } from "@/features/auth/useMe";
import { useBoards } from "@/features/boards/hooks";
import { useTeamId } from "@/features/teams/useCurrentTeam";
import { TeamSwitcher } from "@/components/layout/TeamSwitcher";
import { SyncIndicator } from "@/components/layout/SyncIndicator";

const nav = [
  { to: "/week", label: "My week", icon: CalendarRange },
  { to: "/boards", label: "Boards", icon: KanbanSquare },
  { to: "/sprints", label: "Sprints", icon: Timer },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/goals", label: "Goals", icon: Goal },
  { to: "/team", label: "Team", icon: Users },
];

function NavItem({ to, label, icon: Icon }: (typeof nav)[number]) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          "flex h-[30px] items-center gap-2.5 rounded-md px-2.5 text-[13px] text-sidebar-foreground transition-colors hover:bg-white/[0.05] hover:text-white",
          isActive && "bg-white/[0.08] font-medium text-white",
        )
      }
    >
      <Icon className="size-4 opacity-70" />
      {label}
    </NavLink>
  );
}

function BoardLinks() {
  const { data: boards = [] } = useBoards(useTeamId());

  if (boards.length === 0) return null;

  return (
    <div className="mt-6 space-y-0.5">
      <p className="px-2.5 pb-1.5 text-[12px] text-sidebar-muted">Boards</p>
      {boards.map((board) => (
        <NavLink
          key={board.id}
          to={`/boards/${board.id}`}
          className={({ isActive }) =>
            cn(
              "flex h-[30px] items-center gap-2.5 rounded-md px-2.5 text-[13px] text-sidebar-foreground hover:bg-white/[0.05] hover:text-white",
              isActive && "bg-white/[0.08] font-medium text-white",
            )
          }
        >
          <span className="size-2 rounded-[3px]" style={{ backgroundColor: board.color }} />
          <span className="truncate">{board.name}</span>
        </NavLink>
      ))}
    </div>
  );
}

function UserMenu() {
  const { data: me } = useMe();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const queries = useQueryClient();
  const [leaving, setLeaving] = useState(false);

  const signOut = async () => {
    setLeaving(true);
    await api.auth.logout().catch(() => undefined);
    closeLive();
    session.signOut();
    queries.clear();
    navigate("/login");
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left hover:bg-white/[0.05]">
        <Avatar name={me?.name ?? "?"} color={me?.avatarColor} size="sm" />
        <span className="min-w-0 flex-1 truncate text-[13px] text-sidebar-foreground">{me?.name ?? "…"}</span>
        <Settings className="size-3.5 text-sidebar-muted" />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-56">
        <DropdownMenuItem onSelect={() => navigate("/settings/profile")}>
          <Settings /> Settings
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={toggle}>
          {theme === "dark" ? <Sun /> : <Moon />} {theme === "dark" ? "Light theme" : "Dark theme"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive disabled={leaving} onSelect={signOut}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden w-60 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex">
      <div className="px-3 pt-3">
        <TeamSwitcher />
      </div>
      <nav className="scrollbar-thin flex-1 overflow-y-auto px-3 py-3">
        <div className="space-y-0.5">
          {nav.map((item) => (
            <NavItem key={item.to} {...item} />
          ))}
        </div>
        <BoardLinks />
      </nav>
      <div className="space-y-1.5 px-3 pt-2 pb-3">
        <SyncIndicator />
        <UserMenu />
      </div>
    </aside>
  );
}

export function MobileNav() {
  return (
    <nav className="flex gap-1 overflow-x-auto border-b bg-sidebar px-2 py-1.5 md:hidden">
      {nav.map((item) => (
        <NavItem key={item.to} {...item} />
      ))}
    </nav>
  );
}
