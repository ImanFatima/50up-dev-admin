"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import CloudOutlinedIcon from "@mui/icons-material/CloudOutlined";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ApiError } from "@/lib/http/api-error";
import {
  disconnectGoogleDrive,
  getGoogleDriveConnectUrl,
  getGoogleDriveStatus,
} from "@/lib/integrations/google-drive-service";
import type { GoogleDriveStatus } from "@/types/integrations";
import { FeedbackSnackbar, type Feedback } from "@/components/common/FeedbackSnackbar";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";
import { PageLoader } from "@/components/common/PageLoader";
import { DisconnectGoogleDriveDialog } from "@/components/integrations/DisconnectGoogleDriveDialog";

type StatusState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | ({ status: "success" } & GoogleDriveStatus);

const CALLBACK_ERROR_MESSAGES: Record<string, string> = {
  invalid_state: "The connection request expired or was tampered with. Please try again.",
  token_exchange_failed: "Google didn't confirm the connection. Please try again.",
  no_refresh_token:
    "Google didn't grant offline access. Remove Fettle's prior access in your Google account permissions, then try connecting again.",
  userinfo_failed: "Couldn't retrieve your Google account details. Please try again.",
  folder_setup_failed: "Couldn't set up the Drive folder for recipe images. Please try again.",
  missing_params: "The connection response was incomplete. Please try again.",
};

function callbackErrorMessage(reason: string | null): string {
  return (reason && CALLBACK_ERROR_MESSAGES[reason]) || "Couldn't connect Google Drive. Please try again.";
}

/**
 * Lands here after the OAuth round trip to Google (see connect handler
 * below) with ?googleDrive=connected|error&reason=... in the URL. The query
 * param only drives the one-time toast — connected/disconnected state is
 * always re-fetched from the backend rather than trusted from the URL.
 */
export function GoogleDriveIntegrationView() {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const [statusState, setStatusState] = useState<StatusState>({ status: "loading" });
  const [isConnecting, setIsConnecting] = useState(false);
  const [isDisconnectOpen, setIsDisconnectOpen] = useState(false);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  // Lazy initializer: derived once from the initial render's query params
  // (the one-time OAuth callback), rather than set from an effect.
  const [feedback, setFeedback] = useState<Feedback | null>(() => {
    const googleDrive = searchParams.get("googleDrive");
    if (googleDrive === "connected") {
      return { message: "Google Drive connected successfully.", severity: "success" };
    }
    if (googleDrive === "error") {
      return { message: callbackErrorMessage(searchParams.get("reason")), severity: "error" };
    }
    return null;
  });

  const refetchStatus = useCallback(async () => {
    try {
      const result = await getGoogleDriveStatus();
      setStatusState({ status: "success", ...result });
    } catch (error) {
      setStatusState({
        status: "error",
        message: error instanceof ApiError ? error.message : "Unable to load Google Drive status.",
      });
    }
  }, []);

  useEffect(() => {
    // The backend is the source of truth for connected/disconnected state,
    // not the callback query param — always re-fetch it on mount.
    let cancelled = false;
    getGoogleDriveStatus()
      .then((result) => {
        if (!cancelled) setStatusState({ status: "success", ...result });
      })
      .catch((error) => {
        if (!cancelled) {
          setStatusState({
            status: "error",
            message: error instanceof ApiError ? error.message : "Unable to load Google Drive status.",
          });
        }
      });

    if (searchParams.get("googleDrive")) {
      router.replace(pathname, { scroll: false });
    }

    return () => {
      cancelled = true;
    };
    // Runs once on mount only — the callback params are one-time.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleConnect() {
    setIsConnecting(true);
    try {
      const { authUrl } = await getGoogleDriveConnectUrl();
      window.location.href = authUrl;
    } catch (error) {
      setFeedback({
        message:
          error instanceof ApiError ? error.message : "Unable to start the Google Drive connection.",
        severity: "error",
      });
      setIsConnecting(false);
    }
  }

  async function handleConfirmDisconnect() {
    setIsDisconnecting(true);
    try {
      await disconnectGoogleDrive();
      setIsDisconnectOpen(false);
      setFeedback({ message: "Google Drive disconnected.", severity: "success" });
      await refetchStatus();
    } catch (error) {
      setFeedback({
        message: error instanceof ApiError ? error.message : "Unable to disconnect Google Drive.",
        severity: "error",
      });
    } finally {
      setIsDisconnecting(false);
    }
  }

  return (
    <Paper variant="outlined" sx={{ borderRadius: "16px", p: 3 }}>
      {statusState.status === "loading" && <PageLoader size="medium" />}

      {statusState.status === "error" && <Alert severity="error">{statusState.message}</Alert>}

      {statusState.status === "success" && (
        <Stack spacing={2.5}>
          <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
            <Box
              sx={{
                width: 48,
                height: 48,
                borderRadius: "12px",
                bgcolor: "action.hover",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <CloudOutlinedIcon color={statusState.connected ? "primary" : "disabled"} />
            </Box>
            <Stack spacing={0.25} sx={{ minWidth: 0 }}>
              <Typography sx={{ fontWeight: 700 }}>Google Drive</Typography>
              <Typography variant="body2" color="text.secondary">
                Used to store and serve recipe images.
              </Typography>
            </Stack>
          </Stack>

          {statusState.connected ? (
            <Stack spacing={1.5}>
              <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                <CheckCircleOutlinedIcon fontSize="small" color="success" />
                <Typography variant="body2">
                  Connected as <strong>{statusState.googleAccountEmail}</strong>
                </Typography>
              </Stack>
              <Button
                variant="outlined"
                color="error"
                onClick={() => setIsDisconnectOpen(true)}
                sx={{ alignSelf: "flex-start", borderRadius: 999 }}
              >
                Disconnect
              </Button>
            </Stack>
          ) : (
            <Button
              variant="contained"
              color="primary"
              onClick={handleConnect}
              disabled={isConnecting}
              sx={{ alignSelf: "flex-start", borderRadius: 999 }}
            >
              {isConnecting ? <LoadingSpinner size="small" color="inherit" /> : "Connect Google Drive"}
            </Button>
          )}
        </Stack>
      )}

      <DisconnectGoogleDriveDialog
        open={isDisconnectOpen}
        isSubmitting={isDisconnecting}
        onCancel={() => setIsDisconnectOpen(false)}
        onConfirm={handleConfirmDisconnect}
      />

      <FeedbackSnackbar feedback={feedback} onClose={() => setFeedback(null)} />
    </Paper>
  );
}
