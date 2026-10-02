"use client";

import Box from "@mui/material/Box";
import Switch from "@mui/material/Switch";
import type { AuthUser } from "@/types/auth";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

interface UserStatusToggleProps {
  user: AuthUser;
  isBusy: boolean;
  onActivate: (user: AuthUser) => void;
  onRequestDeactivate: (user: AuthUser) => void;
}

/**
 * Turning a user ON activates immediately (non-destructive). Turning OFF
 * doesn't flip the switch right away — it asks the parent to open a
 * confirmation dialog first, since deactivating immediately signs the user
 * out server-side and is disruptive to undo casually.
 */
export function UserStatusToggle({ user, isBusy, onActivate, onRequestDeactivate }: UserStatusToggleProps) {
  const isActive = user.status === "ACTIVE";

  if (isBusy) {
    return (
      <Box sx={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 58 }}>
        <LoadingSpinner size="small" />
      </Box>
    );
  }

  return (
    <Switch
      checked={isActive}
      onChange={(event) => {
        if (event.target.checked) {
          onActivate(user);
        } else {
          onRequestDeactivate(user);
        }
      }}
      slotProps={{
        input: {
          "aria-label": isActive ? `Deactivate ${user.email}` : `Activate ${user.email}`,
        },
      }}
      color="primary"
    />
  );
}
