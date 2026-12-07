import { useEffect, useRef } from "react";
import { Link, useSearchParams } from "react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { CircleAlert, CircleCheck } from "lucide-react";
import { api } from "@/lib/api";
import { errorMessage, fieldError } from "@/lib/errors";
import { keys } from "@/lib/keys";
import { useToken } from "@/lib/session";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/Spinner";
import { useResendVerification } from "@/features/auth/useResendVerification";
import { useDocumentTitle } from "@/lib/useDocumentTitle";

export function VerifyEmailPage() {
  useDocumentTitle("Verify email");
  const [params] = useSearchParams();
  const email = params.get("email") ?? "";
  const token = params.get("token") ?? "";
  const signedIn = !!useToken();
  const queries = useQueryClient();
  const resend = useResendVerification();
  const verify = useMutation({
    mutationFn: api.auth.verifyEmail,
    onSuccess: () => void queries.invalidateQueries({ queryKey: keys.me }),
  });
  const sent = useRef(false);

  // The link is followed once; StrictMode's second run must not spend it again.
  useEffect(() => {
    if (sent.current || !email || !token) return;

    sent.current = true;
    verify.mutate({ email, token });
  }, [email, token, verify]);

  if (verify.isPending) {
    return (
      <div className="flex items-center gap-3 py-6 text-[13px] text-muted-foreground">
        <Spinner /> Checking your link…
      </div>
    );
  }

  if (verify.isSuccess) {
    return (
      <div className="space-y-5">
        <span className="flex size-10 items-center justify-center rounded-full bg-fern-soft text-fern">
          <CircleCheck className="size-5" />
        </span>
        <div className="space-y-1">
          <h1 className="text-xl font-semibold tracking-tight">Email verified</h1>
          <p className="text-[13px] text-muted-foreground">{email} is confirmed. You can now accept team invitations.</p>
        </div>
        <Button asChild size="lg" className="w-full">
          <Link to={signedIn ? "/week" : "/login"}>{signedIn ? "Go to BridgeBoard" : "Sign in"}</Link>
        </Button>
      </div>
    );
  }

  const expired = !email || !token || !!fieldError(verify.error, "token");

  return (
    <div className="space-y-5">
      <span className="flex size-10 items-center justify-center rounded-full bg-rose-soft text-rose">
        <CircleAlert className="size-5" />
      </span>
      <div className="space-y-1">
        <h1 className="text-xl font-semibold tracking-tight">{expired ? "This link is invalid or has expired" : "Your email couldn't be verified"}</h1>
        <p className="text-[13px] text-muted-foreground">
          {expired ? "Verification links work once, for a day. Send yourself a new one and use the latest email." : errorMessage(verify.error)}
        </p>
      </div>
      {signedIn ? (
        <Button size="lg" className="w-full" disabled={resend.isPending} onClick={() => resend.mutate()}>
          {resend.isPending ? "Sending…" : "Send a new link"}
        </Button>
      ) : (
        <Button asChild size="lg" className="w-full">
          <Link to="/login">Sign in to send a new link</Link>
        </Button>
      )}
    </div>
  );
}
