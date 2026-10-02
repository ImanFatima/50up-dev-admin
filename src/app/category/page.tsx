import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminShell } from "@/components/layout/AdminShell";
import { PageLoader } from "@/components/common/PageLoader";
import { CategoriesView } from "@/components/categories/CategoriesView";

export const metadata: Metadata = {
  title: "Category | Fettle Admin Portal",
  description: "Manage Fettle ingredient and recipe categories.",
};

export default function CategoryPage() {
  return (
    <AdminShell title="Category" subtitle="Organize ingredients and recipes into categories.">
      <Suspense fallback={<PageLoader />}>
        <CategoriesView />
      </Suspense>
    </AdminShell>
  );
}
