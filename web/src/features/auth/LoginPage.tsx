import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { errorMessage, fieldError } from "@/lib/errors";
import { session } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { TwoFactorStep } from "@/features/auth/TwoFactorStep";

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [challenge, setChallenge] = useState<string | null>(null);

  const login = useMutation({
    mutationFn: api.auth.login,
    onSuccess: (result) => {
      if ("twoFactor" in result) setChallenge(result.challenge);
      else session.signIn(result.token);
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    login.mutate({ email, password });
  };

  if (challenge) return <TwoFactorStep challenge={challenge} onBack={() => setChallenge(null)} />;

  const generalError = login.error && !fieldError(login.error, "email") ? errorMessage(login.error) : null;

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">Sign in to BridgeBoard</h1>
        <p className="text-[13px] text-muted-foreground">Welcome back. Your boards are where you left them.</p>
      </div>
      <div className="space-y-3">
        <Field label="Email" htmlFor="email" error={fieldError(login.error, "email")}>
          <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field
          label="Password"
          htmlFor="password"
          error={fieldError(login.error, "password")}
          hint={
            <Link to="/forgot-password" state={{ email }} className="font-medium text-primary hover:underline">
              Forgot password?
            </Link>
          }
        >
          <PasswordInput id="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
      </div>
      {generalError ? <p className="text-xs text-destructive">{generalError}</p> : null}
      <Button type="submit" size="lg" className="w-full" disabled={login.isPending}>
        {login.isPending ? "Signing in…" : "Sign in"}
      </Button>
      <p className="text-center text-[13px] text-muted-foreground">
        New here?{" "}
        <Link to="/register" className="font-medium text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}
