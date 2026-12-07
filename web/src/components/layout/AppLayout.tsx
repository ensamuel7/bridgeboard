import { Navigate, useLocation, useOutlet } from "react-router";
import { motion } from "motion/react";
import { useToken } from "@/lib/session";
import { PageLoading } from "@/components/Spinner";
import { useCurrentTeam } from "@/features/teams/useCurrentTeam";
import { CreateFirstTeam } from "@/features/teams/CreateFirstTeam";
import { InvitationsBanner } from "@/features/teams/InvitationsBanner";
import { VerifyBanner } from "@/components/layout/VerifyBanner";
import { DemoNote } from "@/features/demo/DemoNote";
import { MobileBar, Sidebar } from "@/components/layout/Sidebar";
import { useNotificationsLive } from "@/features/notifications/hooks";
import { useTeamLive } from "@/features/teams/useTeamLive";
import { CommandPalette } from "@/features/search/CommandPalette";

export function AppLayout() {
  const token = useToken();
  const location = useLocation();
  const outlet = useOutlet();
  const { team, isLoading } = useCurrentTeam();

  useNotificationsLive();
  useTeamLive(team?.id ?? 0);

  if (!token) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  return (
    <div className="flex h-dvh overflow-hidden">
      <Sidebar />
      <main className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <MobileBar />
        <DemoNote />
        <CommandPalette />
        <VerifyBanner />
        <InvitationsBanner />
        {isLoading ? (
          <PageLoading />
        ) : team ? (
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex min-h-0 flex-1 flex-col overflow-hidden"
          >
            {outlet}
          </motion.div>
        ) : (
          <CreateFirstTeam />
        )}
      </main>
    </div>
  );
}
