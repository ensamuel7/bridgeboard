import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { useMutation } from "@tanstack/react-query";
import { CircleAlert, CircleCheck } from "lucide-react";
import { api } from "@/lib/api";
import { errorMessage, fieldError } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

function Outcome({ icon, tone, title, children }: { icon: typeof CircleCheck; tone: "good" | "bad"; title: string; children: React.ReactNode }) {
  const Icon = icon;

  return (
    <div className="space-y-5">
      <span className={tone === "good" ? "flex size-10 items-center justify-center rounded-full bg-fern-soft text-fern" : "flex size-10 items-center justify-center rounded-full bg-rose-soft text-rose"}>
        <Icon className="size-5" />
      </span>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">{title}</h1>
        <p className="text-[13px] text-muted-foreground">{children}</p>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  useDocumentTitle("Reset password");
  const [params] = useSearchParams();
  const email = params.get("email") ?? "";
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const reset = useMutation({ mutationFn: api.auth.resetPassword });
  const expired = !!fieldError(reset.error, "token") || !email || !token;

  const submit = (e: FormEvent) => {
    e.preventDefault();

    if (password !== confirm) return;
    reset.mutate({ email, token, password });
  };

  if (reset.isSuccess) {
    return (
      <div className="space-y-5">
        <Outcome icon={CircleCheck} tone="good" title="Password changed">
          You can sign in with your new password. For safety, every other device was signed out.
        </Outcome>
        <Button asChild size="lg" className="w-full">
          <Link to="/login">Sign in</Link>
        </Button>
      </div>
    );
  }

  if (expired) {
    return (
      <div className="space-y-5">
        <Outcome icon={CircleAlert} tone="bad" title="This link has expired">
          Reset links work once, for an hour. Ask for a new one and use the latest email.
        </Outcome>
        <Button asChild size="lg" className="w-full">
          <Link to="/forgot-password" state={{ email }}>
            Send a new link
          </Link>
        </Button>
      </div>
    );
  }

  const mismatch = confirm.length > 0 && confirm !== password;

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">Set a new password</h1>
        <p className="text-[13px] text-muted-foreground">For {email}.</p>
      </div>
      <Input type="email" value={email} autoComplete="username" readOnly hidden />
      <div className="space-y-3">
        <Field label="New password" htmlFor="password" error={fieldError(reset.error, "password")} hint="At least 8 characters.">
          <PasswordInput id="password" autoComplete="new-password" autoFocus required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <Field label="Confirm password" htmlFor="confirm" error={mismatch ? "The passwords don't match." : undefined}>
          <PasswordInput id="confirm" autoComplete="new-password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        </Field>
      </div>
      {reset.error && !fieldError(reset.error, "password") ? <p className="text-xs text-destructive">{errorMessage(reset.error)}</p> : null}
      <Button type="submit" size="lg" className="w-full" disabled={reset.isPending || mismatch}>
        {reset.isPending ? "Saving…" : "Set new password"}
      </Button>
    </form>
  );
}
