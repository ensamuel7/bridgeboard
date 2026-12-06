import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { keys } from "@/lib/keys";
import { session, useToken } from "@/lib/session";

export function useMe() {
  const token = useToken();
  const me = useQuery({ queryKey: keys.me, queryFn: api.me.get, enabled: !!token });

  useEffect(() => {
    if (me.data) session.setUser(me.data.id);
  }, [me.data]);

  return me;
}
