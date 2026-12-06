import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { keys } from "@/lib/keys";
import { useToken } from "@/lib/session";

export function useMe() {
  const token = useToken();
  return useQuery({ queryKey: keys.me, queryFn: api.me.get, enabled: !!token });
}
