import { toast } from "sonner";
import { ApiError, OfflineError } from "@/lib/api";

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError || error instanceof OfflineError) return error.message;
  if (error instanceof Error) return error.message;

  return "Something went wrong.";
}

export function toastError(error: unknown) {
  toast.error(errorMessage(error));
}

export function fieldError(error: unknown, field: string): string | undefined {
  return error instanceof ApiError ? error.field(field) : undefined;
}
