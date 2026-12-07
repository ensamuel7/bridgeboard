import { isRouteErrorResponse, Link, useLocation, useNavigate, useRouteError } from "react-router";
import { TriangleAlert } from "lucide-react";
import { BrandLockup } from "@/components/BrandMark";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/button";
import { persister, queryClient } from "@/lib/queryClient";

function describe(error: unknown): string {
  if (isRouteErrorResponse(error)) return `${error.status} ${error.statusText}`.trim();
  if (error instanceof Error && import.meta.env.DEV) return error.message;

  return "Something went wrong showing this page. Your changes are safe.";
}

function Screen({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <EmptyState
      icon={TriangleAlert}
      title="This page hit a problem"
      description={describe(error)}
      action={
        <div className="flex gap-2">
          <Button variant="outline" onClick={onRetry}>Try again</Button>
          <Button asChild>
            <Link to="/">Back to home</Link>
          </Button>
        </div>
      }
    />
  );
}

// Stale or malformed cached data is a likely cause of a crash, but offline the cache is all there is to show.
const cacheIsDisposable = () => navigator.onLine;

export function RootError() {
  const error = useRouteError();

  const retry = async () => {
    if (cacheIsDisposable()) {
      queryClient.clear();
      await persister.removeClient();
    }

    window.location.reload();
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background p-4">
      <BrandLockup size={28} />
      <div className="w-full max-w-md rounded-2xl border bg-card shadow-sm">
        <Screen error={error} onRetry={() => void retry()} />
      </div>
    </div>
  );
}

export function PageError() {
  const error = useRouteError();
  const navigate = useNavigate();
  const location = useLocation();

  // Navigating to the same location clears the router's error state and renders the page again.
  const retry = () => {
    if (cacheIsDisposable()) void queryClient.resetQueries();
    void navigate(location, { replace: true });
  };

  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <Screen error={error} onRetry={retry} />
    </div>
  );
}
