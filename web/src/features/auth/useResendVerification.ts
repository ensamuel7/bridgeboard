import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, ApiError } from "@/lib/api";
import { toastError } from "@/lib/errors";
import { keys } from "@/lib/keys";

export function useResendVerification() {
  const queries = useQueryClient();

  return useMutation({
    mutationFn: api.me.resendVerification,
    onSuccess: () => toast.success("Verification email sent. The link works for a day."),
    onError: (error) => {
      if (error instanceof ApiError && error.status === 409) {
        toast.success("Your email is already verified");
        void queries.invalidateQueries({ queryKey: keys.me });
        return;
      }

      toastError(error);
    },
  });
}
