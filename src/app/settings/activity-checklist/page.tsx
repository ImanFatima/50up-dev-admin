import type { Metadata } from "next";
import Stack from "@mui/material/Stack";
import { AdminShell } from "@/components/layout/AdminShell";
import { SettingsTabs } from "@/components/settings/SettingsTabs";
import { ActivityChecklistSettingsView } from "@/components/activity/ActivityChecklistSettingsView";

export const metadata: Metadata = {
  title: "Activity Checklist | Fettle Admin Portal",
  description: "Wording and minute bands for the member activity checklist.",
};

export default function ActivityChecklistSettingsPage() {
  return (
    <AdminShell title="Settings" subtitle="Wording and minute bands for the member activity checklist.">
      <Stack spacing={3}>
        <SettingsTabs />
        <ActivityChecklistSettingsView />
      </Stack>
    </AdminShell>
  );
}
