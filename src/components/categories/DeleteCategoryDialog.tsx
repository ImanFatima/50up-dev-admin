import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import type { Category } from "@/types/category";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

interface DeleteCategoryDialogProps {
  category: Category | null;
  isSubmitting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Permanent delete, distinct from deactivate. There's no way to know in
 * advance whether a category is blocked (used by a recipe/ingredient), so
 * this always attempts the delete and surfaces the backend's 409 message
 * inline rather than pre-checking client-side.
 */
export function DeleteCategoryDialog({ category, isSubmitting, error, onCancel, onConfirm }: DeleteCategoryDialogProps) {
  return (
    <Dialog open={Boolean(category)} onClose={isSubmitting ? undefined : onCancel} maxWidth="xs" fullWidth>
      <DialogTitle>Delete this category?</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <DialogContentText>
            &quot;{category?.name}&quot; will be permanently deleted. This cannot be undone.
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
