import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bot, Check, Copy, KeyRound } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { toastError } from "@/lib/errors";
import { keys } from "@/lib/keys";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/Section";

function CopyBlock({ label, text }: { label: string; text: string }) {
  const [copied, setCopied] = useState(false);

  const copy = () =>
    void navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      toast.success(`${label} copied`);
      setTimeout(() => setCopied(false), 1500);
    });

  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-foreground/80">{label}</p>
      <div className="relative rounded-lg border bg-muted/60">
        <pre className="scrollbar-thin overflow-x-auto px-3 py-2.5 pr-11 text-[12px] leading-relaxed whitespace-pre text-foreground">
          <code>{text}</code>
        </pre>
        <Button variant="ghost" size="icon-sm" aria-label={`Copy ${label.toLowerCase()}`} onClick={copy} className="absolute top-1.5 right-1.5">
          {copied ? <Check className="text-fern" /> : <Copy />}
        </Button>
      </div>
    </div>
  );
}

export function AssistantTab() {
  const queries = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const url = `${window.location.origin}/api/mcp`;
  const shown = token ?? "<token>";
  const create = useMutation({
    mutationFn: () => api.me.createToken({ name: "AI assistant", abilities: ["read", "write"], expiresInDays: 365 }),
    onSuccess: (r) => {
      setToken(r.plainText);
      void queries.invalidateQueries({ queryKey: keys.tokens });
    },
    onError: toastError,
  });

  const claude = `claude mcp add --transport http bridgeboard ${url} --header "Authorization: Bearer ${shown}"`;
  const json = JSON.stringify({ mcpServers: { bridgeboard: { type: "http", url, headers: { Authorization: `Bearer ${shown}` } } } }, null, 2);

  return (
    <div className="space-y-5">
      <Section title="Connect an AI assistant" description="Let Claude or another assistant work in BridgeBoard as you.">
        <div className="space-y-5 p-4">
          <div className="flex gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
              <Bot className="size-5" />
            </span>
            <p className="text-[13px] text-muted-foreground">
              BridgeBoard is an MCP server: assistants that speak the Model Context Protocol can list boards, search and read tasks, create and move them, and comment. They get exactly
              the permissions you have, through a token you can revoke at any time.
            </p>
          </div>

          <CopyBlock label="Endpoint" text={url} />

          <div className="flex flex-wrap items-center gap-3 rounded-lg border p-3">
            <KeyRound className="size-4 text-muted-foreground" />
            {token ? (
              <p className="min-w-0 flex-1 text-[13px]">
                <span className="font-medium">Token created, valid for a year.</span> It's in the snippets below and won't be shown again; copy it now.
              </p>
            ) : (
              <p className="min-w-0 flex-1 text-[13px] text-muted-foreground">The assistant needs a personal token that can read and write.</p>
            )}
            <Button size="sm" disabled={create.isPending} onClick={() => create.mutate()}>
              {token ? "Create another" : "Create a token"}
            </Button>
          </div>

          {token ? <CopyBlock label="Token" text={token} /> : null}
          <CopyBlock label="Claude Code" text={claude} />
          <CopyBlock label="JSON config (Claude Desktop, Cursor and others)" text={json} />
          <p className="text-xs text-muted-foreground">Revoke the token under API tokens to disconnect the assistant.</p>
        </div>
      </Section>
    </div>
  );
}
