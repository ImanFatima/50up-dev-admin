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

/** Shared transient toast for post-action feedback — top-right, auto-dismisses after 2.5s. */
export function FeedbackSnackbar({ feedback, onClose }: FeedbackSnackbarProps) {
  return (
    <Snackbar
      open={Boolean(feedback)}
      autoHideDuration={feedback?.actionHref ? null : AUTO_HIDE_DURATION_MS}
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
