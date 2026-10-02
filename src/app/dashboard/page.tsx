import type { Metadata } from "next";
import { AdminShell } from "@/components/layout/AdminShell";
import { DashboardView } from "@/components/dashboard/DashboardView";

export const metadata: Metadata = {
  title: "Dashboard | Fettle Admin Portal",
  description: "Fettle admin portal overview.",
};

export default function DashboardPage() {
  return (
    <AdminShell
      title="Admin Dashboard"
      subtitle="Manage your community, create recipes, and ship grocery lists."
    >
      <DashboardView />
    </AdminShell>
  );
}
