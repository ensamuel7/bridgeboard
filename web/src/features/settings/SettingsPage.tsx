import { useNavigate, useParams } from "react-router";
import { Settings } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProfileTab } from "@/features/settings/ProfileTab";
import { SecurityTab } from "@/features/settings/SecurityTab";
import { TokensTab } from "@/features/settings/TokensTab";
import { NotificationsTab } from "@/features/settings/NotificationsTab";

export function SettingsPage() {
  const { tab = "profile" } = useParams();
  const navigate = useNavigate();

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      <PageHeader title="Settings" description="Your account, notifications, sign-in and API access" icon={<Settings />} />
      <Tabs value={tab} onValueChange={(next) => navigate(`/settings/${next}`)} className="flex flex-1 flex-col overflow-hidden">
        <div className="border-b px-6 py-2">
          <TabsList>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
            <TabsTrigger value="tokens">API tokens</TabsTrigger>
          </TabsList>
        </div>
        <div className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-3xl p-6">
            <TabsContent value="profile"><ProfileTab /></TabsContent>
            <TabsContent value="notifications"><NotificationsTab /></TabsContent>
            <TabsContent value="security"><SecurityTab /></TabsContent>
            <TabsContent value="tokens"><TokensTab /></TabsContent>
          </div>
        </div>
      </Tabs>
    </div>
  );
}
