import Chip from "@mui/material/Chip";

interface UserVerificationChipProps {
  isEmailVerified: boolean;
}

export function UserVerificationChip({ isEmailVerified }: UserVerificationChipProps) {
  return (
    <Chip
      label={isEmailVerified ? "Verified" : "Unverified"}
      size="small"
      color={isEmailVerified ? "success" : "warning"}
      variant="outlined"
      sx={{ fontWeight: 600, borderRadius: "8px" }}
    />
  );
}
