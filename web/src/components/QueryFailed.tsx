import { Link } from "react-router";
import { SearchX } from "lucide-react";
import { ApiError } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";

// A page whose data could not be loaded says so, rather than spinning forever.
export function QueryFailed({ error, what, back, onRetry }: { error: unknown; what: string; back: { to: string; label: string }; onRetry: () => void }) {
  const missing = error instanceof ApiError && (error.status === 404 || error.status === 403);

  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <EmptyState
        icon={SearchX}
        title={missing ? `This ${what} isn't available` : `The ${what} didn't load`}
        description={missing ? `It may have been deleted, or it belongs to a team you're not in.` : errorMessage(error)}
        action={
          <div className="flex gap-2">
            {!missing ? <Button variant="outline" onClick={onRetry}>Try again</Button> : null}
            <Button asChild>
              <Link to={back.to}>{back.label}</Link>
            </Button>
          </div>
        }
      />
    </div>
  );
}
