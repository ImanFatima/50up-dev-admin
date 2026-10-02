import { apiFetch } from "@/lib/http/api-client";
import type { GoogleDriveStatus } from "@/types/integrations";

export function getGoogleDriveStatus(): Promise<GoogleDriveStatus> {
  return apiFetch<GoogleDriveStatus>("/admin/integrations/google-drive/status");
}

/**
 * Returns Google's OAuth consent URL — the caller must do a full page
 * navigation (window.location.href) to it, not a fetch. Google will
 * eventually redirect the raw browser back to GOOGLE_DRIVE_ADMIN_REDIRECT_URL
 * with no way to attach a bearer token to that redirect.
 */
export function getGoogleDriveConnectUrl(): Promise<{ authUrl: string }> {
  return apiFetch<{ authUrl: string }>("/admin/integrations/google-drive/connect");
}

export function disconnectGoogleDrive(): Promise<{ message: string }> {
  return apiFetch<{ message: string }>("/admin/integrations/google-drive", {
    method: "DELETE",
  });
}
