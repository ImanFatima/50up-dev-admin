import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import type { IngredientRecord } from "@/types/grocery";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

interface DeleteRecordDialogProps {
  record: IngredientRecord | null;
  isSubmitting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Unlike categories/users, there's no deactivate path here — this is a real,
 * permanent delete of the ingredient. The backend blocks it entirely (409)
 * if it's referenced by a recipe.
 */
export function DeleteRecordDialog({ record, isSubmitting, error, onCancel, onConfirm }: DeleteRecordDialogProps) {
  return (
    <Dialog open={Boolean(record)} onClose={isSubmitting ? undefined : onCancel} maxWidth="xs" fullWidth>
      <DialogTitle>Delete this ingredient?</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <DialogContentText>
            &quot;{record?.items[0]?.name ?? record?.title}&quot; will be permanently deleted. This cannot be
            undone.
          </DialogContentText>
          {error && <Alert severity="error">{error}</Alert>}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onCancel} disabled={isSubmitting}>
          Cancel
        </Button>
        <Button onClick={onConfirm} color="error" variant="contained" disabled={isSubmitting}>
          {isSubmitting ? <LoadingSpinner size="small" color="inherit" /> : "Delete"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
