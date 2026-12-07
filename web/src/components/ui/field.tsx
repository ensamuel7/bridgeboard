import { createContext, useContext, useId, type ReactNode } from "react";
import { Label } from "@/components/ui/label";

interface FieldControl {
  id: string;
  describedBy?: string;
  invalid: boolean;
}

interface ControlProps {
  id?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false" | "grammar" | "spelling";
}

const FieldContext = createContext<FieldControl | null>(null);

// Controls call this so a Field's label, hint and error reach them without every form wiring ids by hand.
export function useFieldControl<P extends ControlProps>(props: P): P {
  const field = useContext(FieldContext);

  if (!field) return props;

  return {
    ...props,
    id: props.id ?? field.id,
    "aria-describedby": props["aria-describedby"] ?? field.describedBy,
    "aria-invalid": props["aria-invalid"] ?? (field.invalid || undefined),
  };
}

interface FieldProps {
  label: string;
  htmlFor?: string;
  error?: string;
  hint?: ReactNode;
  // For a set of controls (swatches, checkboxes, radios) that one label can't point at: the label names the group instead.
  group?: boolean;
  children: ReactNode;
}

export function Field({ label, htmlFor, error, hint, group, children }: FieldProps) {
  const generated = useId();
  const id = htmlFor ?? generated;
  const messageId = `${id}-message`;
  const labelId = `${id}-label`;
  const describedBy = error || hint ? messageId : undefined;
  const message = error ? <p id={messageId} className="text-xs text-destructive">{error}</p> : hint ? <p id={messageId} className="text-xs text-muted-foreground">{hint}</p> : null;

  if (group) {
    return (
      <div role="group" aria-labelledby={labelId} aria-describedby={describedBy} className="grid gap-1.5">
        <Label id={labelId}>{label}</Label>
        {children}
        {message}
      </div>
    );
  }

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <FieldContext.Provider value={{ id, describedBy, invalid: !!error }}>{children}</FieldContext.Provider>
      {message}
    </div>
  );
}
