import { Suspense } from "react";
import type { Metadata } from "next";
import Stack from "@mui/material/Stack";
import { AdminShell } from "@/components/layout/AdminShell";
import { PageLoader } from "@/components/common/PageLoader";
import { SettingsTabs } from "@/components/settings/SettingsTabs";
import { BulkImportView } from "@/components/bulk-import/BulkImportView";

export const metadata: Metadata = {
  title: "Bulk Import | Fettle Admin Portal",
  description: "Import recipes in bulk from a CSV file.",
};

export default function BulkImportSettingsPage() {
  return (
    <AdminShell title="Settings" subtitle="Import recipes in bulk from a CSV file.">
      <Stack spacing={3}>
        <SettingsTabs />
        <Suspense fallback={<PageLoader />}>
          <BulkImportView />
        </Suspense>
      </Stack>
    </AdminShell>
  );
}
