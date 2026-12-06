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
import { persister, queryClient } from "@/lib/queryClient";
import { router } from "@/router";
import "@fontsource-variable/onest";
import "@/index.css";

outbox.onSynced(() => void queryClient.invalidateQueries());
outbox.onFailure((message) => toast.error(`A change made offline was not saved: ${message}`));

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => void navigator.serviceWorker.register("/sw.js"));
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PersistQueryClientProvider client={queryClient} persistOptions={{ persister, maxAge: 1000 * 60 * 60 * 24 }} onSuccess={() => void outbox.flush()}>
      <MotionConfig reducedMotion="user" transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}>
      <ThemeProvider>
        <TooltipProvider delayDuration={300}>
          <RouterProvider router={router} />
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
      </MotionConfig>
    </PersistQueryClientProvider>
  </StrictMode>,
);
