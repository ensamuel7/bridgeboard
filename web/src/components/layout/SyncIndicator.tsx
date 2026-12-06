import { CloudOff, RefreshCw } from "lucide-react";
import { useOutboxStatus } from "@/lib/outbox";
import { pluralize } from "@/lib/utils";

// Silent while everything is saved; it speaks up only when work is waiting to reach the server.
export function SyncIndicator() {
  const { online, syncing, pending } = useOutboxStatus();

  if (online && !syncing && pending === 0) return null;

  if (syncing) {
    return (
      <p className="mx-1 flex items-center gap-2 rounded-md bg-sidebar-active px-2.5 py-1.5 text-[12px] text-white">
        <RefreshCw className="size-3.5 animate-spin" /> Syncing {pluralize(pending, "change")}
      </p>
    );
  }

  return (
    <p className="mx-1 flex items-start gap-2 rounded-md bg-saffron/15 px-2.5 py-1.5 text-[12px] leading-snug text-saffron">
      <CloudOff className="mt-0.5 size-3.5 shrink-0" />
      <span>
        {online ? "Can't reach the server" : "You're offline"}
        {pending ? <span className="block text-saffron/80">{pluralize(pending, "change")} saved here, will sync</span> : null}
      </span>
    </p>
  );
}
