import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { ShieldCheck } from "lucide-react";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { session } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

export function TwoFactorStep({ challenge, onBack }: { challenge: string; onBack: () => void }) {
  const [useRecovery, setUseRecovery] = useState(false);
  const [value, setValue] = useState("");

  const verify = useMutation({
    mutationFn: api.auth.challenge,
    onSuccess: (result) => session.signIn(result.token),
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    verify.mutate(useRecovery ? { challenge, recoveryCode: value.trim() } : { challenge, code: value.replace(/\s/g, "") });
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <span className="flex size-10 items-center justify-center rounded-full bg-accent text-accent-foreground">
        <ShieldCheck className="size-5" />
      </span>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">Two-factor check</h1>
        <p className="text-[13px] text-muted-foreground">
          {useRecovery ? "Enter one of the recovery codes you saved when you turned on two-factor." : "Enter the six-digit code from your authenticator app."}
        </p>
      </div>
      <Field label={useRecovery ? "Recovery code" : "Code"} htmlFor="code" error={verify.error ? errorMessage(verify.error) : undefined}>
        <Input
          id="code"
          autoFocus
          required
          autoComplete="one-time-code"
          inputMode={useRecovery ? "text" : "numeric"}
          className="h-10 text-center text-lg tracking-[0.3em] tabular"
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={verify.isPending}>
        {verify.isPending ? "Checking…" : "Verify and sign in"}
      </Button>
      <div className="flex justify-between text-[13px]">
        <button type="button" onClick={onBack} className="text-muted-foreground hover:text-foreground">
          Back
        </button>
        <button type="button" onClick={() => { setUseRecovery(!useRecovery); setValue(""); }} className="font-medium text-primary hover:underline">
          {useRecovery ? "Use an authenticator code" : "Use a recovery code"}
        </button>
      </div>
    </form>
  );
}
