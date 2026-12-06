import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("size-4 animate-spin text-muted-foreground", className)} />;
}

export function PageLoading() {
  return (
    <div className="flex flex-1 items-center justify-center p-16">
      <Spinner className="size-5" />
    </div>
  );
}
