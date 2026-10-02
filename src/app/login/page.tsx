import { Suspense } from "react";
import type { Metadata } from "next";
import { AuthShell } from "@/components/auth/AuthShell";
import { PageLoader } from "@/components/common/PageLoader";
import { LoginForm } from "@/components/auth/LoginForm";

export const metadata: Metadata = {
  title: "Login | Fettle Admin Portal",
  description: "Sign in to the Fettle admin portal.",
};

export default function LoginPage() {
  return (
    <AuthShell>
      <Suspense fallback={<PageLoader />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
