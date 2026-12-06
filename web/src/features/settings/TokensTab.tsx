import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, KeyRound, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { formatAgo } from "@/lib/dates";
import { toastError } from "@/lib/errors";
import { keys } from "@/lib/keys";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/EmptyState";
import { FormSheet } from "@/components/FormSheet";
import { Section } from "@/components/Section";

function TokenSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const queries = useQueryClient();
  const [name, setName] = useState("");
  const [write, setWrite] = useState(false);
  const [plain, setPlain] = useState<string | null>(null);
  const create = useMutation({
    mutationFn: api.me.createToken,
    onSuccess: (r) => {
      void queries.invalidateQueries({ queryKey: keys.tokens });
      setPlain(r.plainText);
    },
    onError: toastError,
  });

  const close = (next: boolean) => {
    if (!next) {
      setPlain(null);
      setName("");
      setWrite(false);
    }

    onOpenChange(next);
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    create.mutate({ name, abilities: write ? ["read", "write"] : ["read"] });
  };

  return (
    <FormSheet open={open} onOpenChange={close} title={plain ? "Token created" : "New API token"} description="Send it as Authorization: Bearer <token>.">
      {plain ? (
        <div className="space-y-3">
          <p className="text-[13px] font-medium">Copy your new token now. It won't be shown again.</p>
          <div className="flex items-center gap-2 rounded-md border bg-card px-3 py-2 text-[13px] break-all">
            <span className="flex-1 select-all tabular">{plain}</span>
            <Button variant="ghost" size="icon-sm" aria-label="Copy token" onClick={() => void navigator.clipboard.writeText(plain).then(() => toast.success("Token copied"))}><Copy /></Button>
          </div>
          <div className="flex justify-end">
            <Button onClick={() => close(false)}>Done</Button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} className="grid gap-4">
          <Field label="Token name" hint="Where it will be used, such as a CI job or a script">
            <Input autoFocus required value={name} onChange={(e) => setName(e.target.value)} placeholder="Release script" />
          </Field>
          <div className="space-y-2 rounded-lg border p-3">
            <label className="flex items-center gap-2 text-[13px]">
              <Checkbox checked disabled /> Read: see teams, boards and tasks
            </label>
            <label className="flex items-center gap-2 text-[13px]">
              <Checkbox checked={write} onCheckedChange={(on) => setWrite(on === true)} /> Write: create and change things as you
            </label>
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={create.isPending}>Create token</Button>
          </div>
        </form>
      )}
    </FormSheet>
  );
}

export function TokensTab() {
  const queries = useQueryClient();
  const { data: tokens = [] } = useQuery({ queryKey: keys.tokens, queryFn: api.me.tokens });
  const [creating, setCreating] = useState(false);
  const revoke = useMutation({
    mutationFn: api.me.revokeToken,
    onSuccess: () => {
      void queries.invalidateQueries({ queryKey: keys.tokens });
      toast.success("Token revoked");
    },
    onError: toastError,
  });

  return (
    <Section
      title="Personal API tokens"
      description="Let scripts and integrations use the API as you."
      actions={<Button size="sm" onClick={() => setCreating(true)}><Plus /> New token</Button>}
    >
      {tokens.length === 0 ? (
        <div className="p-4">
          <EmptyState icon={KeyRound} title="No tokens yet" description="Create one for each script or service, so you can revoke it on its own." />
        </div>
      ) : (
        <ul className="divide-y">
          {tokens.map((t) => (
            <li key={t.id} className="flex items-center gap-3 px-4 py-2.5">
              <KeyRound className="size-4 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium">{t.name}</p>
                <p className="text-xs text-muted-foreground">
                  Created {formatAgo(t.createdAt)}, {t.lastUsedAt ? `last used ${formatAgo(t.lastUsedAt)}` : "never used"}
                </p>
              </div>
              <Badge variant={t.abilities.includes("write") || t.abilities.includes("*") ? "saffron" : "muted"}>
                {t.abilities.includes("write") || t.abilities.includes("*") ? "Read and write" : "Read only"}
              </Badge>
              <Button variant="ghost" size="icon-sm" aria-label={`Revoke ${t.name}`} onClick={() => revoke.mutate(t.id)}><Trash2 /></Button>
            </li>
          ))}
        </ul>
      )}
      <TokenSheet open={creating} onOpenChange={setCreating} />
    </Section>
  );
}
