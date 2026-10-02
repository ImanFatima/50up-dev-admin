import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import Stack from "@mui/material/Stack";
import type { SurveyQuestion } from "@/types/survey-question";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

interface DeleteSurveyQuestionDialogProps {
  question: SurveyQuestion | null;
  isSubmitting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * The backend has no usage-conflict guard here: deleting cascades to the
 * question's options and (once member responses exist) any submitted
 * answers, with no warning from the server. This dialog is the only
 * safeguard, so it's deliberately more explicit than the other delete
 * confirmations in this app.
 */
export function DeleteSurveyQuestionDialog({
  question,
  isSubmitting,
  error,
  onCancel,
  onConfirm,
}: DeleteSurveyQuestionDialogProps) {
  return (
    <Dialog open={Boolean(question)} onClose={isSubmitting ? undefined : onCancel} maxWidth="xs" fullWidth>
      <DialogTitle>Delete this question?</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <DialogContentText>
            &quot;{question?.text}&quot; and its options will be permanently deleted. Any member responses
            already submitted for it are deleted too — this cannot be undone.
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
