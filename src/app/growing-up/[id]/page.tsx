import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminShell } from "@/components/layout/AdminShell";
import { PageLoader } from "@/components/common/PageLoader";
import { BackToQuestionsButton } from "@/components/growing-up/analytics/BackToQuestionsButton";
import { QuestionAnalyticsView } from "@/components/growing-up/analytics/QuestionAnalyticsView";

export const metadata: Metadata = {
  title: "Question Analytics | Fettle Admin Portal",
  description: "Response analytics for a survey question.",
};

interface QuestionAnalyticsPageProps {
  params: Promise<{ id: string }>;
}

export default async function QuestionAnalyticsPage({ params }: QuestionAnalyticsPageProps) {
  const { id } = await params;

  return (
    <AdminShell title="Question Analytics" subtitle="Response analytics for this survey question.">
      <BackToQuestionsButton />
      <Suspense fallback={<PageLoader />}>
        <QuestionAnalyticsView questionId={id} />
      </Suspense>
    </AdminShell>
  );
}
