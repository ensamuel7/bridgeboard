import { useNavigate, useParams } from "react-router";
import { Users } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Page, PageBody } from "@/components/Page";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCan } from "@/components/PermissionGate";
import { useCurrentTeam } from "@/features/teams/useCurrentTeam";
import { useRoles, useTags, useTeamInvitations } from "@/features/teams/hooks";
import { StatCard, StatRow } from "@/components/StatCard";
import { MembersTab } from "@/features/teams/MembersTab";
import { RolesTab } from "@/features/teams/RolesTab";
import { TagsTab } from "@/features/teams/TagsTab";
import { WebhooksTab } from "@/features/webhooks/WebhooksTab";
import { TeamSettingsTab } from "@/features/teams/TeamSettingsTab";

function TeamStats({ teamId, manage, memberCount }: { teamId: number; manage: boolean; memberCount: number }) {
  const { data: roles = [] } = useRoles(teamId);
  const { data: invitations = [] } = useTeamInvitations(teamId, manage);
  const { data: tags = [] } = useTags(teamId);

  return (
    <StatRow>
      <StatCard label="Members" value={memberCount} />
      <StatCard label="Roles" value={roles.length} hint={`${roles.filter((r) => !r.isSystem).length} custom`} />
      <StatCard label="Pending invites" value={manage ? invitations.length : "–"} tooltip={manage ? "Invitations not yet accepted" : "Only people who manage members see invitations"} />
      <StatCard label="Tags" value={tags.length} />
    </StatRow>
  );
}

const tabNames: Record<string, string> = { members: "Members", roles: "Roles", tags: "Tags", webhooks: "Webhooks", settings: "Settings" };

export function TeamPage() {
  const { tab = "members" } = useParams();
  const navigate = useNavigate();
  const { team } = useCurrentTeam();
  const can = useCan();

  if (!team) return null;

  return (
    <Page>
      <PageHeader
        title={tabNames[tab] ?? "Team"}
        crumbs={[{ label: "Team", to: "/team" }]}
        description={`${team.memberCount} members. You're ${team.role.name.toLowerCase() === "owner" ? "the owner" : `a ${team.role.name}`}.`}
        icon={<Users />}
      />
      <Tabs value={tab} onValueChange={(next) => navigate(`/team/${next}`)} className="flex flex-1 flex-col overflow-hidden">
        <div className="overflow-x-auto border-b px-4 py-2 sm:px-6">
          <TabsList>
            <TabsTrigger value="members">Members</TabsTrigger>
            <TabsTrigger value="roles">Roles</TabsTrigger>
            <TabsTrigger value="tags">Tags</TabsTrigger>
            {can("webhooks.manage") ? <TabsTrigger value="webhooks">Webhooks</TabsTrigger> : null}
            {can("team.manage") ? <TabsTrigger value="settings">Settings</TabsTrigger> : null}
          </TabsList>
        </div>
        <PageBody className="space-y-5">
          <TeamStats teamId={team.id} manage={can("members.manage")} memberCount={team.memberCount} />
            <TabsContent value="members"><MembersTab team={team} /></TabsContent>
            <TabsContent value="roles"><RolesTab team={team} /></TabsContent>
            <TabsContent value="tags"><TagsTab team={team} /></TabsContent>
            <TabsContent value="webhooks"><WebhooksTab team={team} /></TabsContent>
            <TabsContent value="settings"><TeamSettingsTab team={team} /></TabsContent>
        </PageBody>
      </Tabs>
    </Page>
  );
}
