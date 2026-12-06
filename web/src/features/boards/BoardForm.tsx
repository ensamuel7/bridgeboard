import { useState, type FormEvent } from "react";
import type { BoardInput } from "@/lib/api";
import { fieldError } from "@/lib/errors";
import type { Board } from "@/lib/types";
import { swatches } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { ColorPicker } from "@/components/ColorPicker";

const scales: { label: string; value: number[] }[] = [
  { label: "Fibonacci", value: [1, 2, 3, 5, 8, 13] },
  { label: "Linear", value: [1, 2, 3, 4, 5] },
  { label: "T-shirt as points", value: [1, 3, 5, 8] },
];

interface BoardFormProps {
  board?: Board;
  submitLabel: string;
  pending: boolean;
  error: unknown;
  onSubmit: (input: BoardInput) => void;
}

function suggestKey(name: string): string {
  const words = name.trim().toUpperCase().replace(/[^A-Z0-9 ]/g, "").split(/\s+/).filter(Boolean);

  if (words.length === 0) return "";
  if (words.length === 1) return words[0].slice(0, 4);

  return words.map((w) => w[0]).join("").slice(0, 5);
}

export function BoardForm({ board, submitLabel, pending, error, onSubmit }: BoardFormProps) {
  const [name, setName] = useState(board?.name ?? "");
  const [key, setKey] = useState(board?.key ?? "");
  const [keyTouched, setKeyTouched] = useState(!!board);
  const [description, setDescription] = useState(board?.description ?? "");
  const [color, setColor] = useState(board?.color ?? swatches[0]);
  const [scale, setScale] = useState((board?.pointScale ?? scales[0].value).join(", "));
  const [capacity, setCapacity] = useState(String(board?.weeklyCapacity ?? 20));
  const [allowCustomPoints, setAllowCustomPoints] = useState(board?.allowCustomPoints ?? false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const pointScale = scale.split(/[,\s]+/).map(Number).filter((n) => Number.isFinite(n) && n > 0);

    onSubmit({ name, key: key.toUpperCase(), description, color, pointScale, allowCustomPoints, weeklyCapacity: Number(capacity) || 0 });
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      <div className="grid grid-cols-[1fr_7rem] gap-3">
        <Field label="Name" htmlFor="board-name" error={fieldError(error, "name")}>
          <Input
            id="board-name"
            autoFocus
            required
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (!keyTouched) setKey(suggestKey(e.target.value));
            }}
            placeholder="Website relaunch"
          />
        </Field>
        <Field label="Key" htmlFor="board-key" error={fieldError(error, "key")} hint="Starts task ids">
          <Input
            id="board-key"
            required
            maxLength={8}
            value={key}
            onChange={(e) => {
              setKeyTouched(true);
              setKey(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""));
            }}
            className="tabular uppercase"
          />
        </Field>
      </div>
      <Field label="Description" htmlFor="board-description">
        <Textarea id="board-description" value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-16" placeholder="What this board is for" />
      </Field>
      <Field label="Colour">
        <ColorPicker value={color} onChange={setColor} />
      </Field>
      <div className="grid grid-cols-[1fr_8rem] gap-3">
        <Field label="Point scale" htmlFor="board-scale" error={fieldError(error, "pointScale")} hint={
          <span className="flex flex-wrap gap-1.5">
            {scales.map((s) => (
              <button key={s.label} type="button" className="text-primary hover:underline" onClick={() => setScale(s.value.join(", "))}>
                {s.label}
              </button>
            ))}
          </span>
        }>
          <Input id="board-scale" value={scale} onChange={(e) => setScale(e.target.value)} className="tabular" />
        </Field>
        <Field label="Points a week" htmlFor="board-capacity" hint="Per person">
          <Input id="board-capacity" type="number" min={0} value={capacity} onChange={(e) => setCapacity(e.target.value)} className="tabular" />
        </Field>
      </div>
      <label className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2.5">
        <span>
          <span className="block text-[13px] font-medium">Allow custom points</span>
          <span className="block text-xs text-muted-foreground">Estimates outside the scale, any whole number from 1 to 1000</span>
        </span>
        <Switch checked={allowCustomPoints} onCheckedChange={setAllowCustomPoints} />
      </label>
      <div className="flex justify-end">
        <Button type="submit" disabled={pending}>
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
