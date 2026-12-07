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
import { useDocumentTitle } from "@/lib/useDocumentTitle";

export function RegisterPage() {
  useDocumentTitle("Create an account");
  const [form, setForm] = useState({ name: "", email: "", password: "" });

  const register = useMutation({
    mutationFn: api.auth.register,
    onSuccess: (result) => session.signIn(result.token),
  });

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    register.mutate(form);
  };

  const hasFieldErrors = ["name", "email", "password"].some((f) => fieldError(register.error, f));

  return (
    <form onSubmit={submit} className="space-y-5">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">Create your account</h1>
        <p className="text-[13px] text-muted-foreground">You'll set up a team next. It takes a minute.</p>
      </div>
      <div className="space-y-3">
        <Field label="Name" htmlFor="name" error={fieldError(register.error, "name")}>
          <Input id="name" autoComplete="name" required value={form.name} onChange={set("name")} />
        </Field>
        <Field label="Email" htmlFor="email" error={fieldError(register.error, "email")}>
          <Input id="email" type="email" autoComplete="email" required value={form.email} onChange={set("email")} />
        </Field>
        <Field label="Password" htmlFor="password" error={fieldError(register.error, "password")} hint="At least 8 characters.">
          <PasswordInput id="password" autoComplete="new-password" required minLength={8} value={form.password} onChange={set("password")} />
        </Field>
      </div>
      {register.error && !hasFieldErrors ? <p className="text-xs text-destructive">{errorMessage(register.error)}</p> : null}
      <Button type="submit" size="lg" className="w-full" disabled={register.isPending}>
        {register.isPending ? "Creating account…" : "Create account"}
      </Button>
      <p className="text-center text-[13px] text-muted-foreground">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
