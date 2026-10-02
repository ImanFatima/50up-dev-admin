import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import type { RecipeListItem } from "@/types/recipe";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

interface DeleteRecipeDialogProps {
  recipe: RecipeListItem | null;
  isSubmitting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteRecipeDialog({ recipe, isSubmitting, error, onCancel, onConfirm }: DeleteRecipeDialogProps) {
  return (
    <Dialog open={Boolean(recipe)} onClose={isSubmitting ? undefined : onCancel} maxWidth="xs" fullWidth>
      <DialogTitle>Delete this recipe?</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <DialogContentText>
            &quot;{recipe?.name}&quot; will be permanently deleted. This cannot be undone.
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
