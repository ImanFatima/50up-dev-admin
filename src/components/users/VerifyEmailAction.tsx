"use client";

import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import MarkEmailReadOutlinedIcon from "@mui/icons-material/MarkEmailReadOutlined";
import Tooltip from "@mui/material/Tooltip";
import type { AuthUser } from "@/types/auth";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

interface VerifyEmailActionProps {
  user: AuthUser;
  isBusy: boolean;
  onVerify: (user: AuthUser) => void;
}

/**
 * Manual override for support cases (e.g. a verification email that never
 * arrived and the user isn't self-resolving it). Only rendered for
 * unverified users by the caller — verifying is safe to re-run but there's
 * nothing to do once a user is already verified.
 */
export function VerifyEmailAction({ user, isBusy, onVerify }: VerifyEmailActionProps) {
  if (isBusy) {
    return (
      <Box sx={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 30 }}>
        <LoadingSpinner size="small" />
      </Box>
    );
  }

  return (
    <Tooltip title={`Verify ${user.email}`}>
      <IconButton
        size="small"
        onClick={() => onVerify(user)}
        aria-label={`Verify email for ${user.email}`}
      >
        <MarkEmailReadOutlinedIcon fontSize="small" />
      </IconButton>
    </Tooltip>
  );
}
