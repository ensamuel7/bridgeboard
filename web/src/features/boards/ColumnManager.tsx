import { useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import type { Board, Column } from "@/lib/types";
import { swatches } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Switch } from "@/components/ui/switch";
import { ColorPicker } from "@/components/ColorPicker";
import { useColumnMutations } from "@/features/boards/hooks";

function ColumnRow({ column, mutations, onMove, first, last }: { column: Column; mutations: ReturnType<typeof useColumnMutations>; onMove: (dir: -1 | 1) => void; first: boolean; last: boolean }) {
  const [name, setName] = useState(column.name);
  const update = (input: Partial<Column>) => mutations.update.mutate({ id: column.id, ...input });

  return (
    <li className="grid grid-cols-[auto_1fr_auto_auto_4rem_auto] items-center gap-2 py-2">
      <Popover>
        <PopoverTrigger className="size-4 rounded-full" style={{ backgroundColor: column.color }} aria-label="Column colour" />
        <PopoverContent className="w-auto">
          <ColorPicker value={column.color} onChange={(color) => update({ color })} />
        </PopoverContent>
      </Popover>
      <Input value={name} onChange={(e) => setName(e.target.value)} onBlur={() => name.trim() && name !== column.name && update({ name })} className="h-7" />
      <label className="flex items-center gap-1.5 text-xs" title="Tasks here count as done">
        <Switch checked={column.isDone} onCheckedChange={(isDone) => update({ isDone })} /> Done
      </label>
      <label className="flex items-center gap-1.5 text-xs" title="Moving a task here asks for confirmation">
        <Switch checked={column.requiresConfirmation} onCheckedChange={(requiresConfirmation) => update({ requiresConfirmation })} /> Confirm
      </label>
      <Input
        type="number"
        min={0}
        placeholder="WIP"
        defaultValue={column.wipLimit ?? ""}
        onBlur={(e) => update({ wipLimit: e.target.value ? Number(e.target.value) : null })}
        className="h-7 tabular"
        aria-label="Work in progress limit"
      />
      <div className="flex">
        <Button variant="ghost" size="icon-sm" disabled={first} onClick={() => onMove(-1)} aria-label="Move left">
          <ArrowUp />
        </Button>
        <Button variant="ghost" size="icon-sm" disabled={last} onClick={() => onMove(1)} aria-label="Move right">
          <ArrowDown />
        </Button>
        <Button variant="ghost" size="icon-sm" onClick={() => mutations.remove.mutate(column.id)} aria-label={`Delete ${column.name}`}>
          <Trash2 />
        </Button>
      </div>
    </li>
  );
}

export function ColumnManager({ board }: { board: Board }) {
  const mutations = useColumnMutations(board.id);
  const [name, setName] = useState("");
  const columns = board.columns ?? [];

  const reorder = (index: number, dir: -1 | 1) => {
    const ids = columns.map((c) => c.id);
    [ids[index], ids[index + dir]] = [ids[index + dir], ids[index]];
    mutations.order.mutate(ids);
  };

  return (
    <div className="space-y-3">
      <ul className="divide-y">
        {columns.map((column, i) => (
          <ColumnRow key={column.id} column={column} mutations={mutations} onMove={(dir) => reorder(i, dir)} first={i === 0} last={i === columns.length - 1} />
        ))}
      </ul>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          mutations.add.mutate({ name, color: swatches[columns.length % swatches.length] }, { onSuccess: () => setName("") });
        }}
      >
        <Input required placeholder="New column" value={name} onChange={(e) => setName(e.target.value)} />
        <Button type="submit" variant="outline" disabled={mutations.add.isPending}>
          <Plus /> Add column
        </Button>
      </form>
      <p className="text-xs text-muted-foreground">A column with tasks in it can't be deleted; move them out first.</p>
    </div>
  );
}
