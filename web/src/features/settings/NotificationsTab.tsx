import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Bell, Mail } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { toastError } from "@/lib/errors";
import { keys } from "@/lib/keys";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Section } from "@/components/Section";
import { useMe } from "@/features/auth/useMe";

export function NotificationsTab() {
  const { data: me } = useMe();
  const queries = useQueryClient();
  const toggle = useMutation({
    mutationFn: (notifyByEmail: boolean) => api.me.update({ notifyByEmail }),
    onSuccess: (user) => {
      queries.setQueryData(keys.me, user);
      toast.success(user.notifyByEmail ? "Email notifications on" : "Email notifications off");
    },
    onError: toastError,
  });

  return (
    <Section title="Notifications" description="You're told when you're assigned a task, someone comments on one of yours, or one of your tasks moves.">
      <ul className="divide-y">
        <li className="flex items-center gap-3 px-4 py-3">
          <Bell className="size-4 text-primary" />
          <div className="flex-1">
            <p className="text-[13px] font-medium">In the app</p>
            <p className="text-xs text-muted-foreground">The bell, and a live toast while BridgeBoard is open.</p>
          </div>
          <Badge variant="fern">Always on</Badge>
        </li>
        <li className="flex items-center gap-3 px-4 py-3">
          <Mail className="size-4 text-primary" />
          <label htmlFor="notify-email" className="flex-1 cursor-pointer">
            <p className="text-[13px] font-medium">By email</p>
            <p className="text-xs text-muted-foreground">A copy of each notification sent to {me?.email ?? "your address"}.</p>
          </label>
          <Switch id="notify-email" checked={!!me?.notifyByEmail} disabled={!me || toggle.isPending} onCheckedChange={(on) => toggle.mutate(on)} />
        </li>
      </ul>
    </Section>
  );
}
