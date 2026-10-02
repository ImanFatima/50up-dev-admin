"use client";

import { useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Divider from "@mui/material/Divider";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemText from "@mui/material/ListItemText";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { apiFetch } from "@/lib/http/api-client";
import { ApiError } from "@/lib/http/api-error";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

interface BackfillResult {
  matched: number;
  skipped: Array<{ recipeId: string; recipeName: string; categoryName: string; reason: string }>;
}

function backfillErrorMessage(error: unknown): string {
  // ApiError already carries a safe, user-facing message for both validation
  // failures and the 429 the backend returns when the 2-per-5-minute throttle
  // is hit — show it as-is rather than rewriting it.
  if (error instanceof ApiError) {
    return error.message;
  }
  return "Unable to run the image backfill. Please try again.";
}

/**
 * Temporary admin-only tool: runs POST /admin/recipes/backfill-images using
 * the signed-in admin's own bearer token, so it matches images from
 * whichever Google Drive account they have connected. Never overwrites a
 * recipe that already has an image and is safe to re-run. Remove once the
 * catalog has been backfilled.
 */
export function RecipeImageBackfillCard() {
  const [isRunning, setIsRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BackfillResult | null>(null);

  async function handleRun() {
    setIsRunning(true);
    setError(null);
    try {
      const backfillResult = await apiFetch<BackfillResult>("/admin/recipes/backfill-images", {
        method: "POST",
      });
      setResult(backfillResult);
    } catch (caughtError) {
      setError(backfillErrorMessage(caughtError));
    } finally {
      setIsRunning(false);
    }
  }

  return (
    <Paper variant="outlined" sx={{ borderRadius: "16px", p: 3 }}>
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
            <ImageOutlinedIcon color="primary" />
          </Box>
          <Stack spacing={0.25} sx={{ minWidth: 0 }}>
            <Typography sx={{ fontWeight: 700 }}>Recipe Image Backfill</Typography>
            <Typography variant="body2" color="text.secondary">
              Matches recipe images from your connected Google Drive account for recipes that don&apos;t have
              one yet. Existing images are never overwritten.
            </Typography>
          </Stack>
        </Stack>

        {error && <Alert severity="error">{error}</Alert>}

        <Button
          variant="contained"
          color="primary"
          onClick={handleRun}
          disabled={isRunning}
          sx={{ alignSelf: "flex-start", borderRadius: 999 }}
        >
          {isRunning ? <LoadingSpinner size="small" color="inherit" /> : "Run Backfill"}
        </Button>

        {result && (
          <Stack spacing={1.5}>
            <Divider />
            <Alert severity={result.matched > 0 ? "success" : "info"}>
              Matched {result.matched} {result.matched === 1 ? "image" : "images"}.
            </Alert>

            {result.skipped.length > 0 && (
              <Stack spacing={1}>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  Skipped ({result.skipped.length})
                </Typography>
                <List
                  dense
                  sx={{
                    maxHeight: 280,
                    overflowY: "auto",
                    bgcolor: "action.hover",
                    borderRadius: "12px",
                    py: 0,
                  }}
                >
                  {result.skipped.map((item) => (
                    <ListItem key={item.recipeId} divider>
                      <ListItemText
                        primary={item.recipeName}
                        secondary={`${item.categoryName} — ${item.reason}`}
                      />
                    </ListItem>
                  ))}
                </List>
              </Stack>
            )}
          </Stack>
        )}
      </Stack>
    </Paper>
  );
}
