import { useId, useMemo, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { Check, ChevronsUpDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

export interface ComboOption {
  value: string;
  label: string;
  icon?: ReactNode;
  hint?: string;
  keywords?: string;
}

interface BaseProps {
  options: ComboOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  className?: string;
  align?: "start" | "end";
  // A trigger of the caller's own, such as a "+ Assign" button; the default is a select-like field.
  trigger?: ReactNode;
  "aria-label"?: string;
}

interface SingleProps extends BaseProps {
  value: string | null;
  onChange: (value: string) => void;
}

interface MultiProps extends BaseProps {
  values: string[];
  onChange: (values: string[]) => void;
}

function matches(option: ComboOption, query: string) {
  const q = query.trim().toLowerCase();
  return !q || `${option.label} ${option.hint ?? ""} ${option.keywords ?? ""}`.toLowerCase().includes(q);
}

interface ListProps {
  options: ComboOption[];
  selected: (value: string) => boolean;
  onPick: (value: string) => void;
  searchPlaceholder: string;
  emptyText: string;
  multi: boolean;
}

// The searchable list inside the popover: type to narrow, arrows to move, Enter to pick, Escape to close.
function ComboList({ options, selected, onPick, searchPlaceholder, emptyText, multi }: ListProps) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();
  const list = useRef<HTMLUListElement>(null);
  const shown = useMemo(() => options.filter((o) => matches(o, query)), [options, query]);
  const current = Math.min(active, shown.length - 1);

  const move = (to: number) => {
    const next = Math.max(0, Math.min(shown.length - 1, to));
    setActive(next);
    list.current?.children[next]?.scrollIntoView({ block: "nearest" });
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") (e.preventDefault(), move(current + 1));
    if (e.key === "ArrowUp") (e.preventDefault(), move(current - 1));
    if (e.key === "Home") (e.preventDefault(), move(0));
    if (e.key === "End") (e.preventDefault(), move(shown.length - 1));

    if (e.key === "Enter" && shown[current]) {
      e.preventDefault();
      onPick(shown[current].value);
    }
  };

  return (
    <div className="flex max-h-80 flex-col">
      <div className="flex items-center gap-2 border-b px-2.5">
        <Search className="size-3.5 shrink-0 text-muted-foreground" />
        <input
          autoFocus
          role="combobox"
          aria-expanded
          aria-controls={listId}
          aria-activedescendant={shown[current] ? `${listId}-${current}` : undefined}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKey}
          placeholder={searchPlaceholder}
          className="h-9 min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-muted-foreground pointer-coarse:h-11"
        />
      </div>
      <ul ref={list} id={listId} role="listbox" aria-multiselectable={multi || undefined} className="scrollbar-thin overflow-y-auto p-1">
        {shown.length === 0 ? <li className="px-2 py-6 text-center text-[13px] text-muted-foreground">{emptyText}</li> : null}
        {shown.map((option, i) => {
          const on = selected(option.value);

          return (
            <li
              key={option.value}
              id={`${listId}-${i}`}
              role="option"
              aria-selected={on}
              onMouseMove={() => setActive(i)}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onPick(option.value)}
              className={cn(
                "flex cursor-default items-center gap-2 rounded-md px-2 py-1.5 text-[13px] select-none pointer-coarse:py-2.5",
                i === current && "bg-muted",
              )}
            >
              {multi ? (
                <span className={cn("flex size-4 shrink-0 items-center justify-center rounded-[4px] border", on ? "border-primary bg-primary text-primary-foreground" : "border-input")}>
                  {on ? <Check className="size-3" strokeWidth={3} /> : null}
                </span>
              ) : null}
              {option.icon}
              <span className="min-w-0 flex-1 truncate">{option.label}</span>
              {option.hint ? <span className="shrink-0 text-xs text-muted-foreground">{option.hint}</span> : null}
              {!multi && on ? <Check className="size-3.5 shrink-0 text-primary" /> : null}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// The popover trigger hands its handlers, ref and state to this button through the rest props, so they must all be passed on.
function FieldTrigger({ children, disabled, className, label, ...rest }: ComponentProps<"button"> & { label?: string }) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled}
      aria-label={label}
      className={cn(
        "flex h-8 w-full min-w-0 items-center justify-between gap-2 rounded-md border border-input bg-card px-2.5 text-left text-[13px] shadow-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/25 disabled:opacity-50 pointer-coarse:h-10",
        className,
      )}
    >
      <span className="flex min-w-0 flex-1 items-center gap-2 truncate">{children}</span>
      <ChevronsUpDown className="size-3.5 shrink-0 opacity-50" />
    </button>
  );
}

export function Combobox({ options, value, onChange, placeholder = "Choose…", searchPlaceholder = "Search…", emptyText = "No matches", disabled, className, align = "start", trigger, ...rest }: SingleProps) {
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild disabled={disabled}>
        {trigger ?? (
          <FieldTrigger disabled={disabled} className={className} label={rest["aria-label"]}>
            {current ? (
              <>
                {current.icon}
                <span className="truncate">{current.label}</span>
              </>
            ) : (
              <span className="truncate text-muted-foreground">{placeholder}</span>
            )}
          </FieldTrigger>
        )}
      </PopoverTrigger>
      <PopoverContent align={align} className="w-[max(var(--radix-popover-trigger-width),15rem)] p-0">
        <ComboList
          options={options}
          selected={(v) => v === value}
          onPick={(v) => {
            onChange(v);
            setOpen(false);
          }}
          searchPlaceholder={searchPlaceholder}
          emptyText={emptyText}
          multi={false}
        />
      </PopoverContent>
    </Popover>
  );
}

export function MultiCombobox({ options, values, onChange, placeholder = "Choose…", searchPlaceholder = "Search…", emptyText = "No matches", disabled, className, align = "start", trigger, ...rest }: MultiProps) {
  const picked = options.filter((o) => values.includes(o.value));

  return (
    <Popover>
      <PopoverTrigger asChild disabled={disabled}>
        {trigger ?? (
          <FieldTrigger disabled={disabled} className={className} label={rest["aria-label"]}>
            {picked.length ? <span className="truncate">{picked.map((o) => o.label).join(", ")}</span> : <span className="truncate text-muted-foreground">{placeholder}</span>}
          </FieldTrigger>
        )}
      </PopoverTrigger>
      <PopoverContent align={align} className="w-[max(var(--radix-popover-trigger-width),15rem)] p-0">
        <ComboList
          options={options}
          selected={(v) => values.includes(v)}
          onPick={(v) => onChange(values.includes(v) ? values.filter((x) => x !== v) : [...values, v])}
          searchPlaceholder={searchPlaceholder}
          emptyText={emptyText}
          multi
        />
      </PopoverContent>
    </Popover>
  );
}
