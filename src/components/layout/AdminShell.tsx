"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Box from "@mui/material/Box";
import Drawer from "@mui/material/Drawer";
import { useAuth } from "@/lib/auth/auth-context";
import { AdminSidebar, ADMIN_SIDEBAR_WIDTH } from "@/components/layout/AdminSidebar";
import { AdminTopBar } from "@/components/layout/AdminTopBar";
import { PageLoader } from "@/components/common/PageLoader";
import { UrgentFlagsNotice } from "@/components/layout/UrgentFlagsNotice";
import { useFlaggedSummary } from "@/lib/activity/useFlaggedSummary";

interface AdminShellProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}

/**
 * Shared chrome (sidebar + top bar) for every authenticated admin route,
 * plus the auth gate: redirects to /login unless the restored session
 * belongs to an ADMIN. Used explicitly per page (same pattern as AuthShell
 * for the login/forgot-password pages) rather than a Next.js layout.tsx, so
 * each page can pass its own title/subtitle into the top bar row.
 */
export function AdminShell({ title, subtitle, children }: AdminShellProps) {
  const router = useRouter();
  const { status, user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isAuthorized = status === "authenticated" && user?.role === "ADMIN";
  const flagSummary = useFlaggedSummary(isAuthorized);
  const badges = { "/flagged-members": flagSummary?.urgentCount ?? 0 };

  useEffect(() => {
    if (status === "unauthenticated" || (status === "authenticated" && user?.role !== "ADMIN")) {
      router.replace("/login");
    }
  }, [status, user, router]);

  if (!isAuthorized) {
    return <PageLoader minHeight="100dvh" />;
  }

  return (
    <Box sx={{ display: "flex", minHeight: "100dvh", bgcolor: "background.default" }}>
      <Box
        component="nav"
        sx={{
          display: { xs: "none", md: "block" },
          width: ADMIN_SIDEBAR_WIDTH,
          flexShrink: 0,
          borderRight: "1px solid",
          borderColor: "divider",
        }}
      >
        <Box sx={{ position: "sticky", top: 0, height: "100dvh" }}>
          <AdminSidebar badges={badges} />
        </Box>
      </Box>

      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={() => setMobileOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", md: "none" },
          "& .MuiDrawer-paper": { width: ADMIN_SIDEBAR_WIDTH },
        }}
      >
        <AdminSidebar badges={badges} onNavigate={() => setMobileOpen(false)} />
      </Drawer>

      <Box component="main" sx={{ flex: 1, minWidth: 0, p: { xs: 2.5, sm: 4 } }}>
        <AdminTopBar title={title} subtitle={subtitle} onMenuClick={() => setMobileOpen(true)} />
        <Box sx={{ mt: { xs: 3, sm: 4 } }}>
          <UrgentFlagsNotice summary={flagSummary} />
          {children}
        </Box>
      </Box>
    </Box>
  );
}
