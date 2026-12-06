import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import { MotionConfig } from "motion/react";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { toast } from "sonner";
import { ThemeProvider } from "@/components/theme";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/sonner";
import { outbox } from "@/lib/outbox";
import { closeLive } from "@/lib/live";
import { keys } from "@/lib/keys";
import { session, useUserId } from "@/lib/session";
import { persister, queryClient } from "@/lib/queryClient";
import { router } from "@/router";
import "@fontsource-variable/onest";
import "@/index.css";

outbox.onSynced(() => void queryClient.invalidateQueries());

session.onSignOut(() => {
  closeLive();
  outbox.clear();
  queryClient.clear();
  void persister.removeClient();
});

// The saved user can be out of date (verified or renamed elsewhere) while still inside the stale time, so refresh it on load.
function restored() {
  void queryClient.invalidateQueries({ queryKey: keys.me });
  void outbox.flush();
}

// The saved cache is keyed by the user, so one person's data never loads for the next person to sign in on this browser.
function Root() {
  const userId = useUserId();

  return (
    <PersistQueryClientProvider
      key={userId ?? "signed-out"}
      client={queryClient}
      persistOptions={{
        persister,
        maxAge: 1000 * 60 * 60 * 24,
        buster: String(userId ?? ""),
        dehydrateOptions: { shouldDehydrateQuery: (q) => q.state.status === "success" && q.queryKey[0] !== "attachment" },
      }}
      onSuccess={restored}
    >
      <MotionConfig reducedMotion="user" transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}>
        <ThemeProvider>
          <TooltipProvider delayDuration={300}>
            <RouterProvider router={router} />
            <Toaster />
          </TooltipProvider>
        </ThemeProvider>
      </MotionConfig>
    </PersistQueryClientProvider>
  );
}

outbox.onFailure((message) => toast.error(`A change made offline was not saved: ${message}`));

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => void navigator.serviceWorker.register("/sw.js"));
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
