"use client";

import Image from "next/image";
import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Box from "@mui/material/Box";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import List from "@mui/material/List";
import ListItemButton from "@mui/material/ListItemButton";
import ListItemIcon from "@mui/material/ListItemIcon";
import ListItemText from "@mui/material/ListItemText";
import Badge from "@mui/material/Badge";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import { useAuth } from "@/lib/auth/auth-context";
import { adminNavItems } from "@/components/layout/admin-nav-items";

export const ADMIN_SIDEBAR_WIDTH = 264;

interface AdminSidebarProps {
  /** Called after a nav link is activated — used to close the mobile drawer. */
  onNavigate?: () => void;
  /** A red count beside a nav item (by href), e.g. members with an URGENT flag. Hidden at 0. */
  badges?: Record<string, number>;
}

export function AdminSidebar({ onNavigate, badges = {} }: AdminSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();

  async function handleLogout() {
    onNavigate?.();
    await logout();
    router.push("/login");
  }

  return (
    <Box
      sx={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        bgcolor: "background.paper",
        px: 2.5,
        py: 3,
      }}
    >
      <Box sx={{ mb: 4, px: 0.5 ,mx:"auto" }}>
        <Image src="/logo.png" alt="Fettle" width={160} height={80} style={{ width: "100%", height: "auto", maxWidth: 150 }} />
      </Box>

      <List sx={{ display: "flex", flexDirection: "column", gap: 0.5, p: 0 }}>
        {adminNavItems.map(({ label, href, icon: Icon }) => {
          const isActive = pathname === href || pathname?.startsWith(`${href}/`);
          return (
            <ListItemButton
              key={href}
              component={NextLink}
              href={href}
              onClick={onNavigate}
              selected={isActive}
              sx={{
                borderRadius: "14px",
                py: 1.1,
                "&.Mui-selected": {
                  bgcolor: "primary.light",
                  "&:hover": { bgcolor: "primary.light" },
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 36, color: isActive ? "primary.contrastText" : "text.secondary" }}>
                <Icon fontSize="small" />
              </ListItemIcon>
              <ListItemText
                primary={label}
                slotProps={{
                  primary: {
                    sx: {
                      fontWeight: isActive ? 700 : 500,
                      color: isActive ? "primary.contrastText" : "text.primary",
                      fontSize: 14.5,
                    },
                  },
                }}
              />
              {(badges[href] ?? 0) > 0 && (
                <Badge
                  badgeContent={badges[href]}
                  color="error"
                  max={99}
                  aria-label={`${badges[href]} urgent`}
                  sx={{ mr: isActive ? 1.5 : 1, "& .MuiBadge-badge": { position: "static", transform: "none", fontWeight: 700 } }}
                />
              )}
              {isActive && <ChevronRightIcon fontSize="small" sx={{ color: "primary.contrastText" }} />}
            </ListItemButton>
          );
        })}
      </List>

      <Box sx={{ mt: "auto" }}>
        <ListItemButton
          onClick={handleLogout}
          sx={{
            borderRadius: "14px",
            py: 1.1,
            bgcolor: "error.light",
            "&:hover": { bgcolor: "error.light", opacity: 0.85 },
          }}
        >
          <ListItemIcon sx={{ minWidth: 36, color: "common.white" }}>
            <LogoutOutlinedIcon fontSize="small" />
          </ListItemIcon>
          <ListItemText
            primary="Logout"
            slotProps={{ primary: { sx: { fontSize: 14.5, color: "common.white", fontWeight: 500 } } }}
          />
        </ListItemButton>
      </Box>
    </Box>
  );
}
