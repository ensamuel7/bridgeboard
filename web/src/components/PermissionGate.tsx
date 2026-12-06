import type { ReactNode } from "react";
import { can, type Permission } from "@/lib/permissions";
import { useCurrentTeam } from "@/features/teams/useCurrentTeam";

export function PermissionGate({ permission, children, fallback = null }: { permission: Permission; children: ReactNode; fallback?: ReactNode }) {
  const { team } = useCurrentTeam();
  return <>{can(team, permission) ? children : fallback}</>;
}

export function useCan() {
  const { team } = useCurrentTeam();
  return (permission: Permission) => can(team, permission);
}
