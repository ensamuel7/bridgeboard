import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAcceptInvitation, useMyInvitations } from "@/features/teams/hooks";

export function InvitationsBanner() {
  const { data: invitations = [] } = useMyInvitations();
  const accept = useAcceptInvitation();

  if (invitations.length === 0) return null;

  return (
    <div className="space-y-1 border-b bg-accent/60 px-6 py-2">
      {invitations.map((invite) => (
        <div key={invite.id} className="flex items-center gap-3 text-[13px]">
          <Mail className="size-4 text-accent-foreground" />
          <p className="flex-1">
            <span className="font-medium">{invite.invitedBy}</span> invited you to join <span className="font-medium">{invite.teamName}</span> as {invite.role.name}.
          </p>
          <Button size="sm" disabled={accept.isPending} onClick={() => accept.mutate(invite.token)}>
            Join team
          </Button>
        </div>
      ))}
    </div>
  );
}
