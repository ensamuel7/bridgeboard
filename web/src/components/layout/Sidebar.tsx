import { NavLink, useLocation, useNavigate } from "react-router";
import { BarChart3, ScrollText, CalendarDays, CalendarRange, Goal, KanbanSquare, LogOut, Menu, Moon, Settings, Sun, Timer, Users } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Dialog as DialogPrimitive } from "radix-ui";
import { api } from "@/lib/api";
import { closeLive } from "@/lib/live";
import { session } from "@/lib/session";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useTheme } from "@/components/theme";
import { useMe } from "@/features/auth/useMe";
import { useBoards } from "@/features/boards/hooks";
import { useCurrentTeam, useTeamId } from "@/features/teams/useCurrentTeam";
import { BrandMark } from "@/components/BrandMark";
import { PermissionGate } from "@/components/PermissionGate";
import { TeamSwitcher } from "@/components/layout/TeamSwitcher";
import { SyncIndicator } from "@/components/layout/SyncIndicator";

const nav = [
  { to: "/week", label: "My week", icon: CalendarRange },
  { to: "/boards", label: "Boards", icon: KanbanSquare },
  { to: "/sprints", label: "Sprints", icon: Timer },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/goals", label: "Goals", icon: Goal },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/team", label: "Team", icon: Users },
];

function NavItem({ to, label, icon: Icon }: (typeof nav)[number]) {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          "flex h-[30px] items-center gap-2.5 rounded-md px-2.5 text-[13px] text-sidebar-foreground transition-colors hover:bg-white/[0.05] hover:text-white pointer-coarse:h-10",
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
              "flex h-[30px] items-center gap-2.5 rounded-md px-2.5 text-[13px] text-sidebar-foreground hover:bg-white/[0.05] hover:text-white pointer-coarse:h-10",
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

function SidebarContent() {
  return (
    <>
      <div className="px-3 pt-3">
        <TeamSwitcher />
      </div>
      <nav className="scrollbar-thin flex-1 overflow-y-auto px-3 py-3">
        <div className="space-y-0.5">
          {nav.map((item) => (
            <NavItem key={item.to} {...item} />
          ))}
          <PermissionGate permission="audit.view">
            <NavItem to="/audit" label="Audit log" icon={ScrollText} />
          </PermissionGate>
        </div>
        <BoardLinks />
      </nav>
      <div className="space-y-1.5 px-3 pt-2 pb-3">
        <SyncIndicator />
        <UserMenu />
      </div>
    </>
  );
}

export function Sidebar() {
  return (
    <aside className="hidden w-60 shrink-0 flex-col bg-sidebar text-sidebar-foreground md:flex">
      <SidebarContent />
    </aside>
  );
}

// Phones get the same navigation in a drawer; following a link closes it.
export function MobileBar() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const { team } = useCurrentTeam();

  useEffect(() => setOpen(false), [location.pathname]);

  return (
    <div className="flex h-12 shrink-0 items-center gap-2 bg-sidebar px-2 text-white md:hidden">
      <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
        <DialogPrimitive.Trigger className="flex size-10 items-center justify-center rounded-md hover:bg-white/10" aria-label="Open menu">
          <Menu className="size-5" />
        </DialogPrimitive.Trigger>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-40 animate-fade bg-[#0b1030]/50" />
          <DialogPrimitive.Content className="fixed inset-y-0 left-0 z-40 flex w-[82vw] max-w-72 animate-drawer flex-col bg-sidebar text-sidebar-foreground shadow-2xl outline-none">
            <DialogPrimitive.Title className="sr-only">Navigation</DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">Pages and boards</DialogPrimitive.Description>
            <SidebarContent />
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
      <BrandMark size={26} variant="dark" title="BridgeBoard" />
      <span className="truncate text-[14px] font-semibold">{team?.name ?? "BridgeBoard"}</span>
    </div>
  );
}
