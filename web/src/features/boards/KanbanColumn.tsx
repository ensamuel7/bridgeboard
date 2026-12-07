import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useQueryClient } from "@tanstack/react-query";
import { useVirtualizer } from "@tanstack/react-virtual";
import { ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";
import { toastError } from "@/lib/errors";
import { keys } from "@/lib/keys";
import type { Board, Column, Id, Task } from "@/lib/types";
import { cn, pluralize } from "@/lib/utils";
import { Tooltip } from "@/components/ui/tooltip";
import { Spinner } from "@/components/Spinner";
import { TaskCard } from "@/features/tasks/TaskCard";
import { mergeColumnPage } from "@/features/boards/cache";
import { QuickAdd } from "@/features/boards/QuickAdd";

export const taskKey = (id: Id) => `t:${id}`;
export const columnKey = (id: Id) => `c:${id}`;

const PAGE = 50;
// Short columns animate each card; past this many loaded, the column renders only what is on screen instead.
const VIRTUAL_FROM = 40;

export function hasMoreTasks(board: Board, column: Column): boolean {
  return (board.loadedPages?.[column.id] ?? 1) < Math.ceil(column.taskCount / PAGE);
}

function SortableTask({ task, done, onOpen, disabled }: { task: Task; done: boolean; onOpen: (id: Id) => void; disabled: boolean }) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id: taskKey(task.id), disabled });

  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={cn("touch-manipulation", isDragging && "opacity-30")} {...attributes} {...listeners}>
      <TaskCard task={task} done={done} onClick={() => onOpen(task.id)} className="cursor-pointer" />
    </div>
  );
}

function useRenameColumn(board: Board, column: Column) {
  const queries = useQueryClient();

  return async (name: string) => {
    const rename = (to: string) =>
      queries.setQueryData<Board>(keys.board(board.id), (b) => (b ? { ...b, columns: b.columns?.map((c) => (c.id === column.id ? { ...c, name: to } : c)) } : b));

    rename(name);

    try {
      await api.boards.updateColumn(column.id, { name });
    } catch (error) {
      rename(column.name);
      toastError(error);
    }
  };
}

function ColumnName({ board, column, editable }: { board: Board; column: Column; editable: boolean }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(column.name);
  const rename = useRenameColumn(board, column);

  const finish = (save: boolean) => {
    setEditing(false);
    if (save && draft.trim() && draft.trim() !== column.name) void rename(draft.trim());
    else setDraft(column.name);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") finish(true);
    if (e.key === "Escape") finish(false);
  };

  if (editing) {
    return (
      <input
        autoFocus
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => finish(true)}
        onKeyDown={onKey}
        onFocus={(e) => e.currentTarget.select()}
        aria-label="Column name"
        className="h-7 min-w-0 flex-1 rounded-md border border-ring bg-card px-1.5 text-[13px] font-semibold outline-none"
      />
    );
  }

  if (!editable) return <h3 className="truncate text-[13px] font-semibold">{column.name}</h3>;

  return (
    <Tooltip content="Click to rename">
      <button onClick={() => { setDraft(column.name); setEditing(true); }} className="min-w-0 truncate rounded px-1 -mx-1 text-left text-[13px] font-semibold hover:bg-muted">
        {column.name}
      </button>
    </Tooltip>
  );
}

function ColumnHeader({ board, column, shown, filtered, editable }: { board: Board; column: Column; shown: number; filtered: boolean; editable: boolean }) {
  const count = filtered ? shown : column.taskCount;
  const over = column.wipLimit !== null && column.wipLimit > 0 && column.taskCount > column.wipLimit;
  const countTip = filtered
    ? `${shown} of ${pluralize(column.taskCount, "task")} match the filters`
    : column.wipLimit
      ? `${pluralize(column.taskCount, "task")}; work-in-progress limit ${column.wipLimit}${over ? ", over the limit" : ""}`
      : pluralize(column.taskCount, "task");

  return (
    <div className="flex h-8 items-center gap-2 px-1">
      <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: column.color }} />
      <ColumnName board={board} column={column} editable={editable} />
      <Tooltip content={countTip}>
        <span className={cn("shrink-0 cursor-default text-[12px] tabular", over ? "font-semibold text-rose" : "text-muted-foreground")}>
          {count}
          {column.wipLimit && !filtered ? <span className="text-muted-foreground/70">/{column.wipLimit}</span> : null}
        </span>
      </Tooltip>
      {column.requiresConfirmation ? (
        <Tooltip content="Moves into this column are reviewed">
          <ShieldCheck className="size-3.5 shrink-0 text-muted-foreground" />
        </Tooltip>
      ) : null}
      <span className="flex-1" />
      {column.totalPoints > 0 ? (
        <Tooltip content="Points of every task in this column">
          <span className="shrink-0 cursor-default text-[11.5px] tabular text-muted-foreground">{column.totalPoints} pts</span>
        </Tooltip>
      ) : null}
    </div>
  );
}

function useLoadMore(board: Board, column: Column) {
  const queries = useQueryClient();
  const busy = useRef(false);
  const [loading, setLoading] = useState(false);
  const more = hasMoreTasks(board, column);
  const page = (board.loadedPages?.[column.id] ?? 1) + 1;

  const load = useCallback(async () => {
    if (busy.current || !more) return;

    busy.current = true;
    setLoading(true);

    try {
      const next = await api.boards.columnTasks(column.id, page);
      mergeColumnPage(queries, board.id, column.id, page, next.data);
    } catch (error) {
      toastError(error);
    } finally {
      busy.current = false;
      setLoading(false);
    }
  }, [more, page, column.id, board.id, queries]);

  return { load, loading, more };
}

function EndSentinel({ onVisible, root }: { onVisible: () => void; root: HTMLElement | null }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = ref.current;

    if (!node) return;

    const observer = new IntersectionObserver((entries) => entries[0]?.isIntersecting && onVisible(), { root, rootMargin: "300px" });
    observer.observe(node);
    return () => observer.disconnect();
  }, [onVisible, root]);

  return <div ref={ref} className="h-px" />;
}

interface ListProps {
  tasks: Task[];
  done: boolean;
  onOpen: (id: Id) => void;
  canMove: boolean;
}

function AnimatedList({ tasks, done, onOpen, canMove, animate }: ListProps & { animate: boolean }) {
  return (
    <AnimatePresence initial={false}>
      {tasks.map((task) => (
        <motion.div
          key={task.id}
          layout={animate ? "position" : false}
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={animate ? { opacity: 0, scale: 0.97 } : { opacity: 0, transition: { duration: 0 } }}
        >
          <SortableTask task={task} done={done} onOpen={onOpen} disabled={!canMove} />
        </motion.div>
      ))}
    </AnimatePresence>
  );
}

function VirtualList({ tasks, done, onOpen, canMove, scroller, onNearEnd }: ListProps & { scroller: HTMLElement | null; onNearEnd: () => void }) {
  // The virtualizer returns functions that can't be memoized safely; this app doesn't run the React Compiler, so nothing is lost.
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: tasks.length,
    getScrollElement: () => scroller,
    estimateSize: () => 92,
    overscan: 8,
    gap: 8,
    getItemKey: (i) => tasks[i].id,
  });
  const items = virtualizer.getVirtualItems();
  const last = items[items.length - 1]?.index ?? 0;

  useEffect(() => {
    if (last >= tasks.length - 10) onNearEnd();
  }, [last, tasks.length, onNearEnd]);

  return (
    <div className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
      {items.map((item) => (
        <div
          key={item.key}
          data-index={item.index}
          ref={virtualizer.measureElement}
          className="absolute top-0 left-0 w-full"
          style={{ transform: `translateY(${item.start}px)` }}
        >
          <SortableTask task={tasks[item.index]} done={done} onOpen={onOpen} disabled={!canMove} />
        </div>
      ))}
    </div>
  );
}

interface KanbanColumnProps {
  board: Board;
  column: Column;
  tasks: Task[];
  filtered: boolean;
  onOpen: (id: Id) => void;
  canMove: boolean;
  canCreate: boolean;
  canManage: boolean;
  animate: boolean;
}

export function KanbanColumn({ board, column, tasks, filtered, onOpen, canMove, canCreate, canManage, animate }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: columnKey(column.id) });
  const [scroller, setScroller] = useState<HTMLDivElement | null>(null);
  const { load, loading, more } = useLoadMore(board, column);
  const virtual = tasks.length > VIRTUAL_FROM;

  const ref = useCallback(
    (node: HTMLDivElement | null) => {
      setNodeRef(node);
      setScroller(node);
    },
    [setNodeRef],
  );

  return (
    <div
      className={cn(
        "flex w-[85vw] max-w-[320px] shrink-0 snap-start flex-col gap-1 rounded-xl bg-column p-1.5 pt-1 shadow-[inset_0_0_0_1px_rgba(19,26,58,0.04)] transition-colors sm:w-[288px] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.03)]",
        isOver && "bg-accent shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--primary)_25%,transparent)]",
      )}
    >
      <div className="px-1">
        <ColumnHeader board={board} column={column} shown={tasks.length} filtered={filtered} editable={canManage} />
      </div>
      <div ref={ref} className="scrollbar-thin flex min-h-32 flex-1 flex-col gap-2 overflow-y-auto rounded-lg px-0.5 pt-0.5 pb-2">
        <SortableContext items={tasks.map((t) => taskKey(t.id))} strategy={verticalListSortingStrategy}>
          {virtual ? (
            <VirtualList tasks={tasks} done={column.isDone} onOpen={onOpen} canMove={canMove} scroller={scroller} onNearEnd={load} />
          ) : (
            <AnimatedList tasks={tasks} done={column.isDone} onOpen={onOpen} canMove={canMove} animate={animate} />
          )}
        </SortableContext>
        {more ? (
          <>
            {!virtual ? <EndSentinel onVisible={load} root={scroller} /> : null}
            <p className="flex items-center justify-center gap-2 py-2 text-xs text-muted-foreground">
              {loading ? <Spinner className="size-3.5" /> : null}
              {loading ? "Loading more" : "Scroll for more"}
            </p>
          </>
        ) : null}
        {canCreate ? <QuickAdd board={board} column={column} /> : null}
        {tasks.length === 0 && !more ? (
          <p className="px-2 pt-2 pb-1 text-center text-xs text-muted-foreground/80">{filtered ? "No tasks match the filters" : canMove ? "Drag a card here" : "Nothing here yet"}</p>
        ) : null}
      </div>
    </div>
  );
}
