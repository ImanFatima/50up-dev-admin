"use client";

import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import MenuIcon from "@mui/icons-material/Menu";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useAuth } from "@/lib/auth/auth-context";

interface AdminTopBarProps {
  title: string;
  subtitle?: string;
  onMenuClick: () => void;
}

export function AdminTopBar({ title, subtitle, onMenuClick }: AdminTopBarProps) {
  const { user } = useAuth();
  const initial = user?.email?.trim().charAt(0).toUpperCase() || "?";

  return (
    <Stack
      direction="row"
      spacing={2}
      sx={{
        alignItems: "flex-start",
        justifyContent: "space-between",
        flexWrap: "wrap",
        rowGap: 2,
      }}
    >
      <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start", minWidth: 0 }}>
        <IconButton
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          sx={{ display: { xs: "inline-flex", md: "none" }, mt: 0.5 }}
        >
          <MenuIcon />
        </IconButton>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="h5" sx={{ fontWeight: 700 }}>
            {title}
          </Typography>
          {subtitle && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              {subtitle}
            </Typography>
          )}
        </Box>
      </Stack>

      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center" }}>
        <Tooltip title={user?.email ?? "Account"}>
          <Avatar sx={{ bgcolor: "primary.dark", width: 40, height: 40, fontSize: 16 }}>
            {initial}
          </Avatar>
        </Tooltip>
      </Stack>
    </Stack>
  );
}
