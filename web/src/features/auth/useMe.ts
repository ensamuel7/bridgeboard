import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { keys } from "@/lib/keys";
import { session, useToken } from "@/lib/session";

export function useMe() {
  const token = useToken();
  const me = useQuery({ queryKey: keys.me, queryFn: api.me.get, enabled: !!token });

  useEffect(() => {
    if (!me.data) return;
    session.setUser(me.data.id);
    // Signing in starts with no team chosen: open the one this account last worked in.
    if (!session.teamId() && me.data.currentTeamId) session.selectTeam(me.data.currentTeamId);
  }, [me.data]);

  return me;
}
