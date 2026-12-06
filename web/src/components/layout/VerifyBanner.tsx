import { useState } from "react";
import { MailWarning, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useMe } from "@/features/auth/useMe";
import { useResendVerification } from "@/features/auth/useResendVerification";

const DISMISSED = "bridgeboard.verify-banner";

function dismissedBefore() {
  try {
    return sessionStorage.getItem(DISMISSED) === "1";
  } catch {
    return false;
  }
}

// Shown until the address is verified; dismissing it lasts for this tab's visit only, since invitations still wait on it.
export function VerifyBanner() {
  const { data: me } = useMe();
  const [dismissed, setDismissed] = useState(dismissedBefore);
  const resend = useResendVerification();

  if (!me || me.emailVerified || dismissed) return null;

  const dismiss = () => {
    setDismissed(true);

    try {
      sessionStorage.setItem(DISMISSED, "1");
    } catch {
      // Hidden for now only.
    }
  };

  return (
    <div role="status" className="flex items-center gap-3 border-b bg-saffron-soft/70 px-4 py-1.5 text-[13px] sm:px-6">
      <MailWarning className="size-4 shrink-0 text-[#9a5b00] dark:text-saffron" />
      <p className="min-w-0 flex-1 truncate">
        Verify your email to accept team invitations. We sent a link to <span className="font-medium">{me.email}</span>.
      </p>
      <Button size="sm" variant="ghost" disabled={resend.isPending} onClick={() => resend.mutate()}>
        {resend.isPending ? "Sending…" : "Resend"}
      </Button>
      <Button size="icon-sm" variant="ghost" aria-label="Dismiss" onClick={dismiss}>
        <X />
      </Button>
    </div>
  );
}
