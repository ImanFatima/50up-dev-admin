import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminShell } from "@/components/layout/AdminShell";
import { PageLoader } from "@/components/common/PageLoader";
import { UsersView } from "@/components/users/UsersView";

export const metadata: Metadata = {
  title: "Users | Fettle Admin Portal",
  description: "Manage Fettle user accounts.",
};

export default function UsersPage() {
  return (
    <AdminShell title="Users" subtitle="Manage member accounts and access.">
      <Suspense fallback={<PageLoader />}>
        <UsersView />
      </Suspense>
    </AdminShell>
  );
}
