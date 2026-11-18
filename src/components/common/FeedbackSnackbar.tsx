import Alert from "@mui/material/Alert";
import Link from "@mui/material/Link";
import Snackbar from "@mui/material/Snackbar";
import NextLink from "next/link";

export type FeedbackSeverity = "success" | "error" | "info" | "warning";

export interface Feedback {
  message: string;
  severity: FeedbackSeverity;
  /** Optional in-app link shown after the message, e.g. pointing an admin at a settings page to resolve the error. */
  actionHref?: string;
  actionLabel?: string;
}

interface FeedbackSnackbarProps {
  feedback: Feedback | null;
  onClose: () => void;
}

const AUTO_HIDE_DURATION_MS = 2500;
// Warnings carry something the user has to read and act on, which takes longer than a success tick.
const WARNING_AUTO_HIDE_DURATION_MS = 12000;

function autoHideDurationFor(feedback: Feedback | null): number | null {
  if (feedback?.actionHref) return null;
  return feedback?.severity === "warning" ? WARNING_AUTO_HIDE_DURATION_MS : AUTO_HIDE_DURATION_MS;
}

/**
 * Shared transient toast for post-action feedback — top-right. Auto-dismisses after 2.5s (12s for
 * warnings); stays until dismissed when it carries an action link.
 */
export function FeedbackSnackbar({ feedback, onClose }: FeedbackSnackbarProps) {
  return (
    <Snackbar
      open={Boolean(feedback)}
      autoHideDuration={autoHideDurationFor(feedback)}
      onClose={onClose}
      anchorOrigin={{ vertical: "top", horizontal: "right" }}
    >
      <Alert severity={feedback?.severity ?? "info"} onClose={onClose} sx={{ width: "100%" }}>
        {feedback?.message}
        {feedback?.actionHref && (
          <>
            {" "}
            <Link component={NextLink} href={feedback.actionHref}>
              {feedback.actionLabel ?? "Go to Settings"}
            </Link>
          </>
        )}
      </Alert>
    </Snackbar>
  );
}
