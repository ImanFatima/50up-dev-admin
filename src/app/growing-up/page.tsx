import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminShell } from "@/components/layout/AdminShell";
import { PageLoader } from "@/components/common/PageLoader";
import { GrowingUpView } from "@/components/growing-up/GrowingUpView";

export const metadata: Metadata = {
  title: "Growing UP | Fettle Admin Portal",
  description: "Manage the daily survey questions shown to members.",
};

export default function GrowingUpPage() {
  return (
    <AdminShell title="Growing UP" subtitle="Manage the daily survey questions shown to members.">
      <Suspense fallback={<PageLoader />}>
        <GrowingUpView />
      </Suspense>
    </AdminShell>
  );
}
