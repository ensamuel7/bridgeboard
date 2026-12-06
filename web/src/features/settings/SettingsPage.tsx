import { useNavigate, useParams } from "react-router";
import { Settings } from "lucide-react";
import { PageHeader } from "@/components/PageHeader";
import { Page, PageBody } from "@/components/Page";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ProfileTab } from "@/features/settings/ProfileTab";
import { SecurityTab } from "@/features/settings/SecurityTab";
import { TokensTab } from "@/features/settings/TokensTab";
import { NotificationsTab } from "@/features/settings/NotificationsTab";
import { AssistantTab } from "@/features/settings/AssistantTab";

const tabNames: Record<string, string> = { profile: "Profile", notifications: "Notifications", security: "Security", tokens: "API tokens", assistant: "AI assistant" };

export function SettingsPage() {
  const { tab = "profile" } = useParams();
  const navigate = useNavigate();

  return (
    <Page>
      <PageHeader
        title={tabNames[tab] ?? "Settings"}
        crumbs={[{ label: "Settings", to: "/settings" }]}
        description="Your account, notifications, sign-in and API access"
        icon={<Settings />}
      />
      <Tabs value={tab} onValueChange={(next) => navigate(`/settings/${next}`)} className="flex flex-1 flex-col overflow-hidden">
        <div className="overflow-x-auto border-b px-4 py-2 sm:px-6">
          <TabsList>
            <TabsTrigger value="profile">Profile</TabsTrigger>
            <TabsTrigger value="notifications">Notifications</TabsTrigger>
            <TabsTrigger value="security">Security</TabsTrigger>
            <TabsTrigger value="tokens">API tokens</TabsTrigger>
            <TabsTrigger value="assistant">AI assistant</TabsTrigger>
          </TabsList>
        </div>
        <PageBody width="reading">
            <TabsContent value="profile"><ProfileTab /></TabsContent>
            <TabsContent value="notifications"><NotificationsTab /></TabsContent>
            <TabsContent value="security"><SecurityTab /></TabsContent>
            <TabsContent value="tokens"><TokensTab /></TabsContent>
            <TabsContent value="assistant"><AssistantTab /></TabsContent>
        </PageBody>
      </Tabs>
    </Page>
  );
}
