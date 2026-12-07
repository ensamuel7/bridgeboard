import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { QRCodeSVG } from "qrcode.react";
import { Copy, ShieldCheck, ShieldOff } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { errorMessage, fieldError, toastError } from "@/lib/errors";
import { keys } from "@/lib/keys";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { FormSheet } from "@/components/FormSheet";
import { Section } from "@/components/Section";
import { useMe } from "@/features/auth/useMe";
import { DemoLocked } from "@/features/demo/DemoNote";
import { DEMO_OFF, useDemo } from "@/features/demo/useDemo";

function PasswordForm({ locked }: { locked: boolean }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const change = useMutation({
    mutationFn: api.me.password,
    onSuccess: () => {
      setCurrent("");
      setNext("");
      toast.success("Password changed", { description: "Every other device and API token was signed out." });
    },
  });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    change.mutate({ currentPassword: current, password: next });
  };

  return (
    <Section title="Password">
      <form onSubmit={submit} className="grid gap-3 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <fieldset disabled={locked} className="contents">
        <Field label="Current password" error={fieldError(change.error, "currentPassword")}>
          <PasswordInput autoComplete="current-password" required value={current} onChange={(e) => setCurrent(e.target.value)} />
        </Field>
        <Field label="New password" error={fieldError(change.error, "password")}>
          <PasswordInput autoComplete="new-password" required minLength={8} value={next} onChange={(e) => setNext(e.target.value)} />
        </Field>
        </fieldset>
        <DemoLocked locked={locked}>
          <Button type="submit" disabled={locked || change.isPending}>Change password</Button>
        </DemoLocked>
        {change.error && !fieldError(change.error, "currentPassword") && !fieldError(change.error, "password") ? (
          <p className="text-xs text-destructive sm:col-span-3">{errorMessage(change.error)}</p>
        ) : null}
        <p className="text-xs text-muted-foreground sm:col-span-3">{locked ? DEMO_OFF : "Changing it signs out every other device and API token."}</p>
      </form>
    </Section>
  );
}

function RecoveryCodes({ codes, onDone }: { codes: string[]; onDone: () => void }) {
  const copy = () => void navigator.clipboard.writeText(codes.join("\n")).then(() => toast.success("Recovery codes copied"));

  return (
    <div className="space-y-3">
      <p className="text-[13px]">Two-factor is on. Save these recovery codes somewhere safe: each one signs you in once if you lose your phone. They won't be shown again.</p>
      <div className="grid grid-cols-2 gap-1.5 rounded-lg border bg-muted p-3 text-[13px] tabular sm:grid-cols-4">
        {codes.map((code) => <span key={code} className="select-all">{code}</span>)}
      </div>
      <div className="flex gap-2">
        <Button variant="outline" onClick={copy}><Copy /> Copy codes</Button>
        <Button onClick={onDone}>I've saved them</Button>
      </div>
    </div>
  );
}

function TwoFactorSheet({ open, onOpenChange, onEnabled }: { open: boolean; onOpenChange: (open: boolean) => void; onEnabled: () => void }) {
  const [setup, setSetup] = useState<{ secret: string; otpauthUrl: string } | null>(null);
  const [code, setCode] = useState("");
  const [codes, setCodes] = useState<string[] | null>(null);
  const start = useMutation({ mutationFn: api.me.enableTwoFactor, onSuccess: setSetup, onError: toastError });
  const confirm = useMutation({ mutationFn: api.me.confirmTwoFactor, onSuccess: (r) => setCodes(r.recoveryCodes) });
  const { mutate: begin } = start;
  const asked = useRef(false);

  useEffect(() => {
    if (open && !asked.current) {
      asked.current = true;
      begin();
    }
  }, [open, begin]);

  const close = (next: boolean) => {
    if (!next) {
      if (codes) onEnabled();
      asked.current = false;
      setSetup(null);
      setCodes(null);
      setCode("");
    }

    onOpenChange(next);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    confirm.mutate(code.replace(/\s/g, ""));
  };

  return (
    <FormSheet open={open} onOpenChange={close} title={codes ? "Save your recovery codes" : "Turn on two-factor"} description="Use any authenticator app: 1Password, Google Authenticator, Authy.">
      {codes ? (
        <RecoveryCodes codes={codes} onDone={() => close(false)} />
      ) : !setup ? (
        <p className="text-[13px] text-muted-foreground">Preparing your secret…</p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div className="w-fit rounded-xl border bg-white p-3">
            <QRCodeSVG value={setup.otpauthUrl} size={176} />
          </div>
          <p className="text-[13px]">Scan the code with your authenticator app, then enter the six digits it shows.</p>
          <p className="text-xs text-muted-foreground">
            Can't scan? Enter this key: <span className="font-medium text-foreground select-all tabular break-all">{setup.secret}</span>
          </p>
          <Field label="Code" error={confirm.error ? errorMessage(confirm.error) : undefined}>
            <Input autoFocus inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={(e) => setCode(e.target.value)} className="w-40 text-center tracking-[0.25em] tabular" />
          </Field>
          <Button type="submit" disabled={confirm.isPending}>Confirm and turn on</Button>
        </form>
      )}
    </FormSheet>
  );
}

function EnableTwoFactor({ onEnabled, locked }: { onEnabled: () => void; locked: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex items-center justify-between gap-4 p-4">
      <p className="text-[13px] text-muted-foreground">Ask for a code from an authenticator app each time you sign in.</p>
      <DemoLocked locked={locked}>
        <Button disabled={locked} onClick={() => setOpen(true)}><ShieldCheck /> Turn on</Button>
      </DemoLocked>
      <TwoFactorSheet open={open} onOpenChange={setOpen} onEnabled={onEnabled} />
    </div>
  );
}

function DisableTwoFactor({ onDisabled, locked }: { onDisabled: () => void; locked: boolean }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const disable = useMutation({
    mutationFn: api.me.disableTwoFactor,
    onSuccess: () => {
      toast.success("Two-factor turned off");
      setOpen(false);
      onDisabled();
    },
  });
  const general = disable.error && !fieldError(disable.error, "password") && !fieldError(disable.error, "code") ? errorMessage(disable.error) : undefined;

  const close = (next: boolean) => {
    if (!next) {
      setPassword("");
      setCode("");
      disable.reset();
    }

    setOpen(next);
  };

  return (
    <div className="flex items-center justify-between gap-4 p-4">
      <p className="text-[13px] text-muted-foreground">Sign-ins ask for a code from your authenticator app.</p>
      <DemoLocked locked={locked}>
        <Button variant="outline" disabled={locked} onClick={() => setOpen(true)}>
          <ShieldOff /> Turn off
        </Button>
      </DemoLocked>
      <FormSheet open={open} onOpenChange={close} title="Turn off two-factor" description="Confirm it's you with your password and a current code from your authenticator app.">
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            disable.mutate({ password, code: code.replace(/\s/g, "") });
          }}
        >
          <Field label="Password" htmlFor="off-password" error={fieldError(disable.error, "password")}>
            <PasswordInput id="off-password" autoFocus autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
          <Field label="Code from your app" htmlFor="off-code" error={fieldError(disable.error, "code")}>
            <Input id="off-code" inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={(e) => setCode(e.target.value)} className="w-40 text-center tracking-[0.25em] tabular" />
          </Field>
          {general ? <p className="rounded-md bg-rose-soft px-3 py-2 text-[13px] text-rose">{general}</p> : null}
          <div className="flex justify-end">
            <Button type="submit" variant="destructive" disabled={disable.isPending}>
              Turn off two-factor
            </Button>
          </div>
        </form>
      </FormSheet>
    </div>
  );
}

export function SecurityTab() {
  const { data: me } = useMe();
  const queries = useQueryClient();
  const refresh = () => void queries.invalidateQueries({ queryKey: keys.me });
  const enabled = !!me?.twoFactorEnabled;
  const locked = useDemo().isAccount(me?.email);

  return (
    <div className="space-y-5">
      <PasswordForm locked={locked} />
      <Section title="Two-factor authentication" actions={<Badge variant={enabled ? "fern" : "muted"}>{enabled ? "On" : "Off"}</Badge>}>
        {enabled ? <DisableTwoFactor onDisabled={refresh} locked={locked} /> : <EnableTwoFactor onEnabled={refresh} locked={locked} />}
      </Section>
    </div>
  );
}
