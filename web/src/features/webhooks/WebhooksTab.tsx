import { useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Copy, Plus, RefreshCcw, Send, Trash2, Webhook as WebhookIcon } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { formatAgo, parseTimestamp } from "@/lib/dates";
import { keys } from "@/lib/keys";
import type { Delivery, Team, Webhook } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { FormSheet } from "@/components/FormSheet";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { EmptyState } from "@/components/EmptyState";
import { Section } from "@/components/Section";
import { useTeamMutation } from "@/features/teams/hooks";

const events = [
  { name: "task.created", label: "A task is created" },
  { name: "task.updated", label: "A task is edited" },
  { name: "task.moved", label: "A task changes column" },
  { name: "task.deleted", label: "A task is deleted" },
  { name: "comment.created", label: "Someone comments" },
  { name: "goal.updated", label: "A goal changes" },
];

function EventPicker({ value, onChange }: { value: string[]; onChange: (events: string[]) => void }) {
  const all = value.includes("*");

  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <label className="flex items-center gap-2 text-[13px] sm:col-span-2">
        <Checkbox checked={all} onCheckedChange={(on) => onChange(on ? ["*"] : [])} /> Everything, including events added later
      </label>
      {events.map((event) => (
        <label key={event.name} className={cn("flex items-center gap-2 text-[13px]", all && "opacity-50")}>
          <Checkbox
            disabled={all}
            checked={all || value.includes(event.name)}
            onCheckedChange={(on) => onChange(on ? [...value, event.name] : value.filter((e) => e !== event.name))}
          />
          {event.label}
        </label>
      ))}
    </div>
  );
}

function SecretOnce({ secret, onDone }: { secret: string; onDone: () => void }) {
  return (
    <div className="grid gap-4">
      <p className="text-[13px]">Copy the signing secret now. It's shown this once. Use it to check the X-BridgeBoard-Signature header on each delivery.</p>
      <div className="flex items-center gap-2 rounded-md border bg-muted px-3 py-2 text-[13px] break-all">
        <span className="flex-1 select-all">{secret}</span>
        <Button variant="ghost" size="icon-sm" aria-label="Copy secret" onClick={() => void navigator.clipboard.writeText(secret).then(() => toast.success("Secret copied"))}>
          <Copy />
        </Button>
      </div>
      <div className="flex justify-end">
        <Button onClick={onDone}>Done</Button>
      </div>
    </div>
  );
}

function CreateWebhook({ team, open, onOpenChange }: { team: Team; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [url, setUrl] = useState("");
  const [chosen, setChosen] = useState<string[]>(["task.created", "task.moved"]);
  const [secret, setSecret] = useState<string | null>(null);
  const create = useTeamMutation(team.id, () => api.webhooks.create(team.id, { url, events: chosen }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    create.mutate(undefined, { onSuccess: (hook) => setSecret(hook.secret ?? "") });
  };

  const close = () => {
    setSecret(null);
    setUrl("");
    onOpenChange(false);
  };

  return (
    <FormSheet
      open={open}
      onOpenChange={(next) => (next ? onOpenChange(true) : close())}
      title={secret !== null ? "Webhook added" : "Add a webhook"}
      description="BridgeBoard sends a signed POST to this address when the events you choose happen."
    >
        {secret !== null ? (
          <SecretOnce secret={secret} onDone={close} />
        ) : (
          <form onSubmit={submit} className="grid gap-4">
            <Field label="Payload URL">
              <Input type="url" required placeholder="https://example.com/hooks/bridgeboard" value={url} onChange={(e) => setUrl(e.target.value)} />
            </Field>
            <Field label="Send me" group>
              <EventPicker value={chosen} onChange={setChosen} />
            </Field>
            <div className="flex justify-end">
              <Button type="submit" disabled={create.isPending || chosen.length === 0}>
                Add webhook
              </Button>
            </div>
          </form>
        )}
    </FormSheet>
  );
}

function RotateSheet({ team, hook, open, onOpenChange }: { team: Team; hook: Webhook; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [secret, setSecret] = useState<string | null>(null);
  const rotate = useTeamMutation(team.id, () => api.webhooks.rotateSecret(hook.id));

  const close = (next: boolean) => {
    if (!next) setSecret(null);
    onOpenChange(next);
  };

  return (
    <FormSheet open={open} onOpenChange={close} title={secret ? "New signing secret" : "Rotate the signing secret?"} description={hook.url}>
      {secret !== null ? (
        <SecretOnce secret={secret} onDone={() => close(false)} />
      ) : (
        <div className="space-y-4">
          <p className="text-[13px]">
            BridgeBoard signs every delivery with a new secret from now on, and the old one stops working at once. Update the receiving service with the new secret straight
            after, or it will reject deliveries.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => close(false)}>
              Cancel
            </Button>
            <Button disabled={rotate.isPending} onClick={() => rotate.mutate(undefined, { onSuccess: (h) => setSecret(h.secret ?? "") })}>
              <RefreshCcw /> Rotate secret
            </Button>
          </div>
        </div>
      )}
    </FormSheet>
  );
}

// Pings are delivered by the queue worker, so poll briefly until the delivery shows up.
function awaitingPing(deliveries: Delivery[] | undefined, pingedAt: number | null) {
  if (pingedAt === null || Date.now() - pingedAt > 15_000) return false;

  return !(deliveries ?? []).some((d) => parseTimestamp(d.createdAt).getTime() >= pingedAt - 2_000);
}

function Deliveries({ hook, pingedAt }: { hook: Webhook; pingedAt: number | null }) {
  const { data: deliveries = [], isLoading } = useQuery({
    queryKey: keys.deliveries(hook.id),
    queryFn: () => api.webhooks.deliveries(hook.id),
    refetchInterval: (query) => (awaitingPing(query.state.data, pingedAt) ? 1_000 : false),
  });

  if (isLoading) return <p className="px-4 py-3 text-xs text-muted-foreground">Loading deliveries…</p>;
  if (deliveries.length === 0) return <p className="px-4 py-3 text-xs text-muted-foreground">Nothing sent yet. Send a ping to try it.</p>;

  return (
    <ul className="divide-y border-t text-xs">
      {deliveries.map((d) => {
        const ok = d.statusCode >= 200 && d.statusCode < 300;

        return (
          <li key={d.id} className="flex items-center gap-3 px-4 py-1.5">
            <Badge variant={ok ? "fern" : "rose"} className="tabular">{d.statusCode || "failed"}</Badge>
            <span className="w-32 font-medium">{d.event}</span>
            <span className="flex-1 truncate text-muted-foreground">{d.error || (d.attempt > 1 ? `Attempt ${d.attempt}` : "")}</span>
            <span className="tabular text-muted-foreground">{d.durationMs} ms</span>
            <span className="w-20 text-right text-muted-foreground">{formatAgo(d.createdAt)}</span>
          </li>
        );
      })}
    </ul>
  );
}

function WebhookRow({ team, hook }: { team: Team; hook: Webhook }) {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [pingedAt, setPingedAt] = useState<number | null>(null);
  const toggle = useTeamMutation(team.id, (isActive: boolean) => api.webhooks.update(hook.id, { isActive }));
  const remove = useTeamMutation(team.id, () => api.webhooks.remove(hook.id), "Webhook deleted");
  const ping = useTeamMutation(team.id, () => api.webhooks.ping(hook.id), "Ping sent");

  function sendPing() {
    ping.mutate(undefined, {
      onSuccess: () => {
        setPingedAt(Date.now());
        setOpen(true);
      },
    });
  }

  return (
    <li>
      <div className="flex items-center gap-3 px-4 py-2.5">
        <Switch checked={hook.isActive} onCheckedChange={(on) => toggle.mutate(on)} aria-label="Active" />
        <button className="min-w-0 flex-1 text-left" onClick={() => setOpen(!open)}>
          <p className="truncate text-[13px] font-medium">{hook.url}</p>
          <p className="truncate text-xs text-muted-foreground">{hook.events.includes("*") ? "Every event" : hook.events.join(", ")}</p>
        </button>
        <Button variant="ghost" size="sm" onClick={sendPing} disabled={ping.isPending}>
          <Send /> Ping
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setRotating(true)}>
          <RefreshCcw /> Rotate secret
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label="Delete webhook" onClick={() => setDeleting(true)}>
          <Trash2 />
        </Button>
      </div>
      {open ? <Deliveries hook={hook} pingedAt={pingedAt} /> : null}
      <RotateSheet team={team} hook={hook} open={rotating} onOpenChange={setRotating} />
      <ConfirmDialog open={deleting} onOpenChange={setDeleting} title="Delete this webhook?" description={hook.url} confirmLabel="Delete" destructive onConfirm={() => remove.mutate(undefined)} />
    </li>
  );
}

export function WebhooksTab({ team }: { team: Team }) {
  const { data: hooks = [] } = useQuery({ queryKey: keys.webhooks(team.id), queryFn: () => api.webhooks.list(team.id) });
  const [creating, setCreating] = useState(false);

  return (
    <Section
      title="Webhooks"
      description="Connect BridgeBoard to chat, CI or your own services. Click one to see its recent deliveries."
      actions={
        <Button size="sm" onClick={() => setCreating(true)}>
          <Plus /> Add webhook
        </Button>
      }
    >
      {hooks.length === 0 ? (
        <div className="p-4">
          <EmptyState icon={WebhookIcon} title="No webhooks yet" description="Post task changes to Slack, kick off a deploy when a card reaches Done, or sync with another tool." />
        </div>
      ) : (
        <ul className="divide-y">
          {hooks.map((hook) => (
            <WebhookRow key={hook.id} team={team} hook={hook} />
          ))}
        </ul>
      )}
      <CreateWebhook team={team} open={creating} onOpenChange={setCreating} />
    </Section>
  );
}
