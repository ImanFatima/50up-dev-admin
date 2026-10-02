import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import type { AuthUser } from "@/types/auth";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

interface DeactivateUserDialogProps {
  user: AuthUser | null;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Deactivating immediately revokes the user's session server-side (their
 * access token stops working on their next request), so this is a
 * meaningful, hard-to-casually-undo action that needs explicit confirmation.
 */
export function DeactivateUserDialog({
  user,
  isSubmitting,
  onCancel,
  onConfirm,
}: DeactivateUserDialogProps) {
  return (
    <Dialog open={Boolean(user)} onClose={isSubmitting ? undefined : onCancel} maxWidth="xs" fullWidth>
      <DialogTitle>Deactivate this account?</DialogTitle>
      <DialogContent>
        <DialogContentText>
          {user?.email} will be signed out immediately and won&apos;t be able to sign back
          in until you reactivate their account.
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button onClick={onConfirm} color="error" variant="contained" disabled={isSubmitting}>
          {isSubmitting ? <LoadingSpinner size="small" color="inherit" /> : "Deactivate"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
