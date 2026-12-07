import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { Dialog as DialogPrimitive } from "radix-ui";
import { BarChart3, CalendarRange, CornerDownLeft, Goal as GoalIcon, KanbanSquare, Plus, Search, Settings, SquareCheck, Timer, User } from "lucide-react";
import { api } from "@/lib/api";
import { keys } from "@/lib/keys";
import { cn } from "@/lib/utils";
import { Avatar } from "@/components/ui/avatar";
import { Spinner } from "@/components/Spinner";
import { useTeamId } from "@/features/teams/useCurrentTeam";
import { palette, usePaletteOpen } from "@/features/search/palette";
import { NewTaskSheet } from "@/features/search/NewTaskSheet";

interface Item {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: ReactNode;
  run: () => void;
}

function useDebounced(value: string, ms: number) {
  const [settled, setSettled] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), ms);
    return () => clearTimeout(timer);
  }, [value, ms]);

  return settled;
}

const icon = (Icon: typeof Search) => <Icon className="size-4 shrink-0 text-muted-foreground" />;

export function CommandPalette() {
  const open = usePaletteOpen();
  const team = useTeamId();
  const navigate = useNavigate();
  const location = useLocation();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [newTask, setNewTask] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const q = useDebounced(query.trim(), 180);
  const searching = q.length >= 2;
  const results = useQuery({ queryKey: keys.search(team, q), queryFn: () => api.teams.search(team, q), enabled: open && searching && team > 0, placeholderData: (p) => p });
  const onBoard = location.pathname.match(/^\/boards\/(\d+)/)?.[1];

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        palette.toggle();
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const [wasOpen, setWasOpen] = useState(open);

  if (open !== wasOpen) {
    setWasOpen(open);
    if (!open) setQuery("");
  }

  const items = useMemo<Item[]>(() => {
    const go = (to: string) => () => navigate(to);
    const actions: Item[] = [
      { id: "new-task", group: "Actions", label: "New task", icon: icon(Plus), run: () => setNewTask(true) },
      { id: "new-board", group: "Actions", label: "New board", icon: icon(KanbanSquare), run: go("/boards?new=1") },
      { id: "week", group: "Go to", label: "My week", icon: icon(CalendarRange), run: go("/week") },
      { id: "analytics", group: "Go to", label: "Analytics", icon: icon(BarChart3), run: go("/analytics") },
      { id: "settings", group: "Go to", label: "Settings", icon: icon(Settings), run: go("/settings") },
    ];
    const needle = query.trim().toLowerCase();
    const matchedActions = actions.filter((a) => !needle || a.label.toLowerCase().includes(needle));
    const r = searching ? results.data : undefined;

    if (!r) return matchedActions;

    return [
      ...r.tasks.map((t) => ({ id: `t${t.id}`, group: "Tasks", label: t.title, hint: t.key, icon: icon(SquareCheck), run: go(`/boards/${t.boardId}?task=${t.id}`) })),
      ...r.boards.map((b) => ({ id: `b${b.id}`, group: "Boards", label: b.name, hint: b.key, icon: <span className="mx-1 size-2.5 shrink-0 rounded-[3px]" style={{ backgroundColor: b.color }} />, run: go(`/boards/${b.id}`) })),
      ...r.goals.map((g) => ({ id: `g${g.id}`, group: "Goals", label: g.title, icon: icon(GoalIcon), run: go(`/goals/${g.id}`) })),
      ...r.sprints.map((s) => ({ id: `s${s.id}`, group: "Sprints", label: s.name, hint: s.status, icon: icon(Timer), run: go("/sprints") })),
      ...r.members.map((m) => ({ id: `m${m.userId}`, group: "People", label: m.name, hint: m.role.name, icon: <Avatar name={m.name} color={m.avatarColor} size="xs" />, run: go("/team/members") })),
      ...matchedActions,
    ];
  }, [query, searching, results.data, navigate]);

  const current = Math.min(active, items.length - 1);

  const pick = (item: Item) => {
    palette.close();
    item.run();
  };

  const move = (to: number) => {
    const next = (to + items.length) % Math.max(items.length, 1);
    setActive(next);
    list.current?.querySelector(`[data-index="${next}"]`)?.scrollIntoView({ block: "nearest" });
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const to = { ArrowDown: current + 1, ArrowUp: current - 1 }[e.key];

    if (to !== undefined) {
      e.preventDefault();
      move(to);
    }

    if (e.key === "Enter" && items[current]) {
      e.preventDefault();
      pick(items[current]);
    }
  };

  let lastGroup = "";

  return (
    <>
      <DialogPrimitive.Root open={open} onOpenChange={(next) => (next ? palette.open() : palette.close())}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="fixed inset-0 z-50 animate-fade bg-[#0b1030]/40 backdrop-blur-[2px]" />
          <DialogPrimitive.Content className="fixed top-[12vh] left-1/2 z-50 flex max-h-[70vh] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 animate-pop flex-col overflow-hidden rounded-xl border bg-popover shadow-2xl outline-none">
            <DialogPrimitive.Title className="sr-only">Search</DialogPrimitive.Title>
            <DialogPrimitive.Description className="sr-only">Search tasks, boards, goals, sprints and people, or run an action</DialogPrimitive.Description>
            <div className="flex items-center gap-2.5 border-b px-4">
              <Search className="size-4 shrink-0 text-muted-foreground" />
              <input
                autoFocus
                role="combobox"
                aria-expanded
                aria-controls="palette-list"
                aria-activedescendant={items[current] ? `palette-${items[current].id}` : undefined}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onKey}
                placeholder="Search tasks, boards, goals, people… or type a key like WEB-12"
                className="h-12 min-w-0 flex-1 bg-transparent text-[14px] outline-none placeholder:text-muted-foreground"
              />
              {results.isFetching && searching ? <Spinner /> : null}
            </div>
            <ul ref={list} id="palette-list" role="listbox" className="scrollbar-thin flex-1 overflow-y-auto p-1.5">
              {searching && results.data && items.length === 0 ? <li className="px-3 py-8 text-center text-[13px] text-muted-foreground">Nothing matches "{q}".</li> : null}
              {items.map((item, i) => {
                const header = item.group !== lastGroup ? item.group : null;
                lastGroup = item.group;

                return (
                  <li key={item.id} role="presentation">
                    {header ? <p className="px-2.5 pt-2.5 pb-1 text-[11.5px] font-medium text-muted-foreground">{header}</p> : null}
                    <div
                      id={`palette-${item.id}`}
                      role="option"
                      aria-selected={i === current}
                      data-index={i}
                      onMouseMove={() => setActive(i)}
                      onClick={() => pick(item)}
                      className={cn("flex cursor-default items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13.5px] pointer-coarse:py-3", i === current && "bg-muted")}
                    >
                      {item.icon}
                      <span className="min-w-0 flex-1 truncate">{item.label}</span>
                      {item.hint ? <span className="shrink-0 text-[12px] tabular text-muted-foreground">{item.hint}</span> : null}
                      {i === current ? <CornerDownLeft className="size-3.5 shrink-0 text-muted-foreground" /> : null}
                    </div>
                  </li>
                );
              })}
            </ul>
            <p className="flex items-center gap-3 border-t px-4 py-2 text-[11.5px] text-muted-foreground">
              <span><kbd className="font-medium">↑↓</kbd> to move</span>
              <span><kbd className="font-medium">Enter</kbd> to open</span>
              <span><kbd className="font-medium">Esc</kbd> to close</span>
              <span className="flex-1" />
              <User className="size-3" /> Searches this team
            </p>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
      <NewTaskSheet open={newTask} onOpenChange={setNewTask} boardId={onBoard ? Number(onBoard) : undefined} />
    </>
  );
}
