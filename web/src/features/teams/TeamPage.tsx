import { useNavigate, useParams } from "react-router";
import { Users } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCan } from "@/components/PermissionGate";
import { useCurrentTeam } from "@/features/teams/useCurrentTeam";
import { MembersTab } from "@/features/teams/MembersTab";
import { RolesTab } from "@/features/teams/RolesTab";
import { TagsTab } from "@/features/teams/TagsTab";
import { WebhooksTab } from "@/features/webhooks/WebhooksTab";
import { TeamSettingsTab } from "@/features/teams/TeamSettingsTab";

export function TeamPage() {
  const { tab = "members" } = useParams();
  const navigate = useNavigate();
  const { team } = useCurrentTeam();
  const can = useCan();

  if (!team) return null;

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <PageHeader title={team.name} description={`${team.memberCount} members. You're ${team.role.name.toLowerCase() === "owner" ? "the owner" : `a ${team.role.name}`}.`} icon={<Users />} />
      <Tabs value={tab} onValueChange={(next) => navigate(`/team/${next}`)} className="flex flex-1 flex-col overflow-hidden">
        <div className="border-b px-6 py-2">
          <TabsList>
            <TabsTrigger value="members">Members</TabsTrigger>
            <TabsTrigger value="roles">Roles</TabsTrigger>
            <TabsTrigger value="tags">Tags</TabsTrigger>
            {can("webhooks.manage") ? <TabsTrigger value="webhooks">Webhooks</TabsTrigger> : null}
            {can("team.manage") ? <TabsTrigger value="settings">Settings</TabsTrigger> : null}
          </TabsList>
        </div>
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-4xl p-6">
            <TabsContent value="members"><MembersTab team={team} /></TabsContent>
            <TabsContent value="roles"><RolesTab team={team} /></TabsContent>
            <TabsContent value="tags"><TagsTab team={team} /></TabsContent>
            <TabsContent value="webhooks"><WebhooksTab team={team} /></TabsContent>
            <TabsContent value="settings"><TeamSettingsTab team={team} /></TabsContent>
          </div>
        </div>
      </Tabs>
    </div>
  );
}
