import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  closestCorners,
  DndContext,
  pointerWithin,
  type CollisionDetection,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ShieldCheck } from "lucide-react";
import { toastError } from "@/lib/errors";
import type { Board, Column, Id, Task } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Tooltip } from "@/components/ui/tooltip";
import { useCan } from "@/components/PermissionGate";
import { TaskCard } from "@/features/tasks/TaskCard";
import { positionAt, sortByPosition } from "@/features/boards/position";
import { QuickAdd } from "@/features/boards/QuickAdd";
import { useStatusChange } from "@/features/boards/StatusChange";

// Where the pointer is wins; corners only decide when it is between columns.
const collide: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length > 0 ? hits : closestCorners(args);
};

const taskKey = (id: Id) => `t:${id}`;
const columnKey = (id: Id) => `c:${id}`;

function SortableTask({ task, done, onOpen, disabled }: { task: Task; done: boolean; onOpen: (id: Id) => void; disabled: boolean }) {
  const { setNodeRef, attributes, listeners, transform, transition, isDragging } = useSortable({ id: taskKey(task.id), disabled });

  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={cn(isDragging && "opacity-30")} {...attributes} {...listeners}>
      <TaskCard task={task} done={done} onClick={() => onOpen(task.id)} className="cursor-pointer" />
    </div>
  );
}

function ColumnHeader({ column, count, points }: { column: Column; count: number; points: number }) {
  const over = column.wipLimit !== null && column.wipLimit > 0 && count > column.wipLimit;

  return (
    <div className="flex h-8 items-center gap-2 px-1">
      <span className="size-2 rounded-full" style={{ backgroundColor: column.color }} />
      <h3 className="truncate text-[13px] font-semibold">{column.name}</h3>
      <span className={cn("text-[12px] tabular", over ? "font-semibold text-rose" : "text-muted-foreground")}>
        {count}
        {column.wipLimit ? <span className="text-muted-foreground/70">/{column.wipLimit}</span> : null}
      </span>
      {column.requiresConfirmation ? (
        <Tooltip content="Moves into this column are reviewed">
          <ShieldCheck className="size-3.5 text-muted-foreground" />
        </Tooltip>
      ) : null}
      <span className="flex-1" />
      {points > 0 ? <span className="text-[11.5px] tabular text-muted-foreground">{points} pts</span> : null}
    </div>
  );
}

interface KanbanColumnProps {
  board: Board;
  column: Column;
  tasks: Task[];
  onOpen: (id: Id) => void;
  canMove: boolean;
  canCreate: boolean;
  animate: boolean;
}

function KanbanColumn({ board, column, tasks, onOpen, canMove, canCreate, animate }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: columnKey(column.id) });
  const points = tasks.reduce((sum, t) => sum + (t.points ?? 0), 0);

  return (
    <div className="flex w-[280px] shrink-0 flex-col gap-1.5">
      <ColumnHeader column={column} count={tasks.length} points={points} />
      <div
        ref={setNodeRef}
        className={cn("scrollbar-thin -mx-1 flex min-h-32 flex-1 flex-col gap-2 overflow-y-auto rounded-xl px-1 pt-0.5 pb-4 transition-colors", isOver && "bg-accent/70")}
      >
        <SortableContext items={tasks.map((t) => taskKey(t.id))} strategy={verticalListSortingStrategy}>
          <AnimatePresence initial={false}>
            {tasks.map((task) => (
              <motion.div
                key={task.id}
                layout={animate ? "position" : false}
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={animate ? { opacity: 0, scale: 0.97 } : { opacity: 0, transition: { duration: 0 } }}
              >
                <SortableTask task={task} done={column.isDone} onOpen={onOpen} disabled={!canMove} />
              </motion.div>
            ))}
          </AnimatePresence>
        </SortableContext>
        {canCreate ? <QuickAdd board={board} column={column} /> : null}
      </div>
    </div>
  );
}

// Layout animation and dnd-kit's own transforms would fight, so it pauses while dragging and for a moment after the drop.
function useSettling(dragging: boolean): boolean {
  const [settling, setSettling] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    clearTimeout(timer.current);

    if (dragging) setSettling(true);
    else timer.current = setTimeout(() => setSettling(false), 350);

    return () => clearTimeout(timer.current);
  }, [dragging]);

  return settling;
}

function useColumnsWithTasks(board: Board, tasks: Task[]) {
  return useMemo(() => {
    const byColumn = new Map<Id, Task[]>();

    for (const column of board.columns ?? []) byColumn.set(column.id, []);
    for (const task of tasks) byColumn.get(task.columnId)?.push(task);
    for (const [id, list] of byColumn) byColumn.set(id, sortByPosition(list));

    return byColumn;
  }, [board.columns, tasks]);
}

// Where a drop lands: the column, and the index among that column's other tasks.
function dropTarget(event: DragEndEvent, byColumn: Map<Id, Task[]>, all: Task[]) {
  const activeId = Number(String(event.active.id).slice(2));
  const overId = String(event.over?.id ?? "");
  const dragged = all.find((t) => t.id === activeId);

  if (!dragged || !overId) return null;

  if (overId.startsWith("c:")) {
    const columnId = Number(overId.slice(2));
    const others = (byColumn.get(columnId) ?? []).filter((t) => t.id !== activeId);
    return { dragged, columnId, others, index: others.length };
  }

  const overTask = all.find((t) => t.id === Number(overId.slice(2)));

  if (!overTask) return null;

  const column = byColumn.get(overTask.columnId) ?? [];
  const others = column.filter((t) => t.id !== activeId);
  const overIndex = others.findIndex((t) => t.id === overTask.id);
  const movingDown = overTask.columnId === dragged.columnId && column.findIndex((t) => t.id === activeId) < column.findIndex((t) => t.id === overTask.id);

  return { dragged, columnId: overTask.columnId, others, index: movingDown ? overIndex + 1 : overIndex };
}

export function Kanban({ board, tasks, onOpen }: { board: Board; tasks: Task[]; onOpen: (id: Id) => void }) {
  const can = useCan();
  const status = useStatusChange(board);
  const byColumn = useColumnsWithTasks(board, tasks);
  const [active, setActive] = useState<Task | null>(null);
  const settling = useSettling(active !== null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  const columns = board.columns ?? [];

  const onDragStart = (event: DragStartEvent) => setActive(tasks.find((t) => taskKey(t.id) === event.active.id) ?? null);

  const onDragEnd = (event: DragEndEvent) => {
    setActive(null);
    const target = dropTarget(event, byColumn, tasks);

    if (!target) return;

    const position = positionAt(target.others, target.index);

    if (target.columnId === target.dragged.columnId) {
      if (position !== target.dragged.position) status.move.mutate({ taskId: target.dragged.id, columnId: target.columnId, position }, { onError: toastError });
      return;
    }

    // Every change of column is confirmed first; until then the card stays where it was.
    status.ask({ task: target.dragged, columnId: target.columnId, position });
  };

  return (
    <DndContext sensors={sensors} collisionDetection={collide} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setActive(null)}>
      <div className="scrollbar-thin flex h-full gap-5 overflow-x-auto px-6 pt-4">
        {columns.map((column) => (
          <KanbanColumn
            key={column.id}
            board={board}
            column={column}
            tasks={byColumn.get(column.id) ?? []}
            onOpen={onOpen}
            canMove={can("tasks.move")}
            canCreate={can("tasks.create")}
            animate={!settling}
          />
        ))}
      </div>
      <DragOverlay>{active ? <TaskCard task={active} dragging /> : null}</DragOverlay>
      {status.sheet}
    </DndContext>
  );
}
