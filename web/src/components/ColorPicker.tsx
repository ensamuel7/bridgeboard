import { Check } from "lucide-react";
import { cn, swatches } from "@/lib/utils";

export function ColorPicker({ value, onChange }: { value: string; onChange: (color: string) => void }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {swatches.map((color) => (
        <button
          key={color}
          type="button"
          aria-label={`Colour ${color}`}
          onClick={() => onChange(color)}
          className={cn("flex size-6 items-center justify-center rounded-full ring-offset-2 ring-offset-popover transition", value === color && "ring-2 ring-foreground/40")}
          style={{ backgroundColor: color }}
        >
          {value === color ? <Check className="size-3 text-white" strokeWidth={3} /> : null}
        </button>
      ))}
    </div>
  );
}
