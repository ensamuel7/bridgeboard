import { useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router";
import { useMutation } from "@tanstack/react-query";
import { MailCheck } from "lucide-react";
import { api } from "@/lib/api";
import { errorMessage, fieldError } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

export function ForgotPasswordPage() {
  useDocumentTitle("Forgot password");
  const location = useLocation();
  const [email, setEmail] = useState((location.state as { email?: string } | null)?.email ?? "");
  const request = useMutation({ mutationFn: api.auth.forgotPassword });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    request.mutate(email);
  };

  if (request.isSuccess) {
    return (
      <div className="space-y-5">
        <span className="flex size-10 items-center justify-center rounded-full bg-fern-soft text-fern">
          <MailCheck className="size-5" />
        </span>
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight">Check your email</h1>
          <p className="text-[13px] text-muted-foreground">
            If <span className="font-medium text-foreground">{email}</span> has an account, a link to set a new password is on its way. It works for an hour.
          </p>
        </div>
        <Button asChild variant="outline" className="w-full">
          <Link to="/login">Back to sign in</Link>
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">Reset your password</h1>
        <p className="text-[13px] text-muted-foreground">Enter the email you sign in with and we'll send you a link to set a new one.</p>
      </div>
      <Field label="Email" htmlFor="email" error={fieldError(request.error, "email") ?? (request.error ? errorMessage(request.error) : undefined)}>
        <Input id="email" type="email" autoComplete="email" autoFocus required value={email} onChange={(e) => setEmail(e.target.value)} />
      </Field>
      <Button type="submit" size="lg" className="w-full" disabled={request.isPending}>
        {request.isPending ? "Sending…" : "Send reset link"}
      </Button>
      <p className="text-center text-[13px] text-muted-foreground">
        Remembered it?{" "}
        <Link to="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
