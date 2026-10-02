import Chip from "@mui/material/Chip";
import type { UserStatus } from "@/types/auth";

interface UserStatusChipProps {
  status: UserStatus;
}

export function UserStatusChip({ status }: UserStatusChipProps) {
  const isActive = status === "ACTIVE";
  return (
    <Chip
      label={isActive ? "Active" : "Inactive"}
      size="small"
      color={isActive ? "success" : "default"}
      variant="outlined"
      sx={{ fontWeight: 600, borderRadius: "8px" }}
    />
  );
}
