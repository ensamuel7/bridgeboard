import { useEffect, useMemo, useRef, useState } from "react";
import {
  closestCorners,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  pointerWithin,
  TouchSensor,
  useSensor,
  useSensors,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { toastError } from "@/lib/errors";
import type { Board, Id, Task } from "@/lib/types";
import { useCan } from "@/components/PermissionGate";
import { TaskCard } from "@/features/tasks/TaskCard";
import { positionAt, sortByPosition } from "@/features/boards/position";
import { useStatusChange } from "@/features/boards/StatusChange";
import { hasMoreTasks, KanbanColumn, taskKey } from "@/features/boards/KanbanColumn";

// Where the pointer is wins; corners only decide when it is between columns.
const collide: CollisionDetection = (args) => {
  const hits = pointerWithin(args);
  return hits.length > 0 ? hits : closestCorners(args);
};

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

function groupByColumn(board: Board, tasks: Task[]) {
  const byColumn = new Map<Id, Task[]>();

  for (const column of board.columns ?? []) byColumn.set(column.id, []);
  for (const task of tasks) byColumn.get(task.columnId)?.push(task);
  for (const [id, list] of byColumn) byColumn.set(id, sortByPosition(list));

  return byColumn;
}

// Where a drop lands: the column, and the index among that column's other loaded tasks.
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

interface KanbanProps {
  board: Board;
  tasks: Task[];
  filtered: boolean;
  onOpen: (id: Id) => void;
}

export function Kanban({ board, tasks, filtered, onOpen }: KanbanProps) {
  const can = useCan();
  const status = useStatusChange(board);
  const byColumn = useMemo(() => groupByColumn(board, tasks), [board, tasks]);
  const allByColumn = useMemo(() => groupByColumn(board, board.tasks ?? []), [board]);
  const [active, setActive] = useState<Task | null>(null);
  const settling = useSettling(active !== null);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const columns = board.columns ?? [];

  const onDragStart = (event: DragStartEvent) => setActive(tasks.find((t) => taskKey(t.id) === event.active.id) ?? null);

  const onDragEnd = (event: DragEndEvent) => {
    setActive(null);
    // Positions come from every loaded task, not just those the filters show, so a filtered drop keeps the real order.
    const target = dropTarget(event, allByColumn, board.tasks ?? []);

    if (!target) return;

    const column = columns.find((c) => c.id === target.columnId);
    const position = positionAt(target.others, target.index, column ? hasMoreTasks(board, column) : false);

    if (target.columnId === target.dragged.columnId) {
      if (position !== target.dragged.position) status.move.mutate({ taskId: target.dragged.id, columnId: target.columnId, position }, { onError: toastError });
      return;
    }

    // Every change of column is confirmed first; until then the card stays where it was.
    status.ask({ task: target.dragged, columnId: target.columnId, position });
  };

  return (
    <DndContext sensors={sensors} collisionDetection={collide} onDragStart={onDragStart} onDragEnd={onDragEnd} onDragCancel={() => setActive(null)}>
      <div className="scrollbar-thin flex h-full snap-x snap-mandatory gap-3 overflow-x-auto px-4 pt-4 pb-4 sm:snap-none sm:px-6">
        {columns.map((column) => (
          <KanbanColumn
            key={column.id}
            board={board}
            column={column}
            tasks={byColumn.get(column.id) ?? []}
            filtered={filtered}
            onOpen={onOpen}
            canMove={can("tasks.move")}
            canCreate={can("tasks.create")}
            canManage={can("boards.manage")}
            animate={!settling}
          />
        ))}
        <div className="w-1 shrink-0" />
      </div>
      <DragOverlay>{active ? <TaskCard task={active} dragging /> : null}</DragOverlay>
      {status.sheet}
    </DndContext>
  );
}
