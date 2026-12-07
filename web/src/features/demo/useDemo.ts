import { useQuery } from "@tanstack/react-query";
import { keys } from "@/lib/keys";

export const DEMO_OFF = "This is the public demo, so this is switched off.";

interface AppConfig {
  demo?: boolean;
  demoAccounts?: string[];
}

async function fetchConfig(): Promise<AppConfig> {
  const response = await fetch("/api/config", { cache: "no-store" });

  if (!response.ok) return {};
  return (await response.json()) as AppConfig;
}

// The API refuses these actions anyway; this only lets the UI say so before anyone tries.
export function useDemo() {
  const { data } = useQuery({ queryKey: keys.config, queryFn: fetchConfig, staleTime: Infinity });
  const accounts = data?.demoAccounts ?? [];

  return {
    on: !!data?.demo,
    account: accounts[0] ?? "",
    isAccount: (email?: string) => !!email && accounts.includes(email.toLowerCase()),
  };
}
