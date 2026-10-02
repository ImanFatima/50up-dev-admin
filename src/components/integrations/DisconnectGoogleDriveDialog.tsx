import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

interface DisconnectGoogleDriveDialogProps {
  open: boolean;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Disconnecting breaks recipe image uploads until an admin reconnects, so
 * this is a meaningful, hard-to-casually-undo action that needs explicit
 * confirmation.
 */
export function DisconnectGoogleDriveDialog({
  open,
  isSubmitting,
  onCancel,
  onConfirm,
}: DisconnectGoogleDriveDialogProps) {
  return (
    <Dialog open={open} onClose={isSubmitting ? undefined : onCancel} maxWidth="xs" fullWidth>
      <DialogTitle>Disconnect Google Drive?</DialogTitle>
      <DialogContent>
        <DialogContentText>
          Recipe image uploads will stop working until Google Drive is reconnected. Existing
          recipe images already stored will keep working.
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button onClick={onConfirm} color="error" variant="contained" disabled={isSubmitting}>
          {isSubmitting ? <LoadingSpinner size="small" color="inherit" /> : "Disconnect"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
