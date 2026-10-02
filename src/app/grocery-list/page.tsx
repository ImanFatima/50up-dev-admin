import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminShell } from "@/components/layout/AdminShell";
import { PageLoader } from "@/components/common/PageLoader";
import { GroceryListView } from "@/components/grocery/GroceryListView";

export const metadata: Metadata = {
  title: "Grocery List | Fettle Admin Portal",
  description: "Manage Fettle grocery ingredient records.",
};

export default function GroceryListPage() {
  return (
    <AdminShell title="Ingredients List" subtitle="Manage ingredient records used across recipes.">
      <Suspense fallback={<PageLoader />}>
        <GroceryListView />
      </Suspense>
    </AdminShell>
  );
}
