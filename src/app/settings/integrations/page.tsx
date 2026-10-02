import { Suspense } from "react";
import type { Metadata } from "next";
import Stack from "@mui/material/Stack";
import { AdminShell } from "@/components/layout/AdminShell";
import { PageLoader } from "@/components/common/PageLoader";
import { GoogleDriveIntegrationView } from "@/components/integrations/GoogleDriveIntegrationView";
import { RecipeImageBackfillCard } from "@/components/integrations/RecipeImageBackfillCard";
import { SettingsTabs } from "@/components/settings/SettingsTabs";

export const metadata: Metadata = {
  title: "Settings | Fettle Admin Portal",
  description: "Connect third-party services used by the admin portal.",
};

export default function IntegrationsSettingsPage() {
  return (
    <AdminShell title="Settings" subtitle="Connect third-party services used by the admin portal.">
      <Stack spacing={3}>
        <SettingsTabs />
        <Suspense fallback={<PageLoader />}>
          <GoogleDriveIntegrationView />
        </Suspense>
        <RecipeImageBackfillCard />
      </Stack>
    </AdminShell>
  );
}
