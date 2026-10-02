import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { PageLoader } from "@/components/common/PageLoader";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export const metadata: Metadata = {
  title: "Reset Password | Fettle Admin Portal",
  description: "Choose a new password for your Fettle admin account.",
};

export default function ResetPasswordPage() {
  return (
    <AuthShell>
      <Suspense fallback={<PageLoader />}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
