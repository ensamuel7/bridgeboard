import { api } from "@/lib/api";
import { session } from "@/lib/session";

// Opens the team here and remembers it on the account, so the next sign-in, on any device, opens it too.
export function chooseTeam(id: number) {
  session.selectTeam(id);
  api.me.team(id).catch(() => {
    // Only the next sign-in misses it; the team is open here either way.
  });
}
