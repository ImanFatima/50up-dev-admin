import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminShell } from "@/components/layout/AdminShell";
import { PageLoader } from "@/components/common/PageLoader";
import { RecipesView } from "@/components/recipes/RecipesView";

export const metadata: Metadata = {
  title: "Recipes | Fettle Admin Portal",
  description: "Create and manage anchor meal recipes.",
};

export default function RecipesPage() {
  return (
    <AdminShell title="Recipes" subtitle="Create and manage anchor meal recipes.">
      <Suspense fallback={<PageLoader />}>
        <RecipesView />
      </Suspense>
    </AdminShell>
  );
}
