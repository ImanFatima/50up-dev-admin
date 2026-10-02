"use client";

import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { RECIPE_IMAGE_ACCEPTED_TYPES, RECIPE_IMAGE_MAX_BYTES } from "@/types/recipe";

/**
 * What should happen to the recipe's image the next time the form is saved.
 * "none" means leave whatever's already on the recipe (or lack thereof)
 * untouched — nothing is sent to the server for this field on save.
 */
export type PendingImageAction = { type: "none" } | { type: "upload"; file: File } | { type: "remove" };

interface RecipeImageUploadProps {
  /** The image currently persisted on the recipe — null for a brand-new recipe or one without an image yet. */
  imageUrl: string | null;
  pendingAction: PendingImageAction;
  onChange: (action: PendingImageAction) => void;
  disabled?: boolean;
}

const ACCEPT_ATTRIBUTE = RECIPE_IMAGE_ACCEPTED_TYPES.join(",");

function validateFile(file: File): string | null {
  if (!RECIPE_IMAGE_ACCEPTED_TYPES.includes(file.type as (typeof RECIPE_IMAGE_ACCEPTED_TYPES)[number])) {
    return "Only JPEG, PNG, and WebP images are allowed.";
  }
  if (file.size > RECIPE_IMAGE_MAX_BYTES) {
    return "Image must be 5MB or smaller.";
  }
  return null;
}

/**
 * Just a picker/preview — it never talks to the server itself. The chosen
 * file (or removal) is only actually uploaded/deleted when the recipe form
 * is saved, keyed by whatever id the create/update call just returned.
 */
export function RecipeImageUpload({ imageUrl, pendingAction, onChange, disabled }: RecipeImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [pickerError, setPickerError] = useState<string | null>(null);

  const pendingFile = pendingAction.type === "upload" ? pendingAction.file : null;
  // Derived during render rather than via an effect + setState — the effect
  // below only revokes the previous object URL, it never sets state.
  const previewObjectUrl = useMemo(() => (pendingFile ? URL.createObjectURL(pendingFile) : null), [pendingFile]);

  useEffect(() => {
    return () => {
      if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    };
  }, [previewObjectUrl]);

  function handleFileSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const clientError = validateFile(file);
    if (clientError) {
      setPickerError(clientError);
      return;
    }

    setPickerError(null);
    onChange({ type: "upload", file });
  }

  function handleRemove() {
    setPickerError(null);
    // Nothing persisted and nothing pending to remove either — just clear
    // any selection rather than scheduling a pointless delete call.
    onChange(imageUrl ? { type: "remove" } : { type: "none" });
  }

  const displayImageUrl = pendingAction.type === "remove" ? null : previewObjectUrl ?? imageUrl;
  const canRemove = pendingAction.type === "upload" || (pendingAction.type === "none" && Boolean(imageUrl));

  return (
    <Stack spacing={1.5}>
      <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
        Recipe Image
      </Typography>

      <Stack direction="row" spacing={2} sx={{ alignItems: "center", flexWrap: "wrap" }}>
        <Box
          sx={{
            width: 96,
            height: 96,
            borderRadius: "12px",
            border: "1px solid",
            borderColor: "divider",
            overflow: "hidden",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            bgcolor: "action.hover",
            flexShrink: 0,
          }}
        >
          {displayImageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- hotlinked directly from Google Drive, an arbitrary external domain that can't be pre-registered with next/image
            <img src={displayImageUrl} alt="Recipe" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          ) : (
            <ImageOutlinedIcon color="disabled" />
          )}
        </Box>

        <Stack direction="row" spacing={1}>
          <Button
            variant="outlined"
            color="inherit"
            disabled={disabled}
            onClick={() => fileInputRef.current?.click()}
            sx={{ borderRadius: 999 }}
          >
            {displayImageUrl ? "Change image" : "Upload image"}
          </Button>
          {canRemove && (
            <Button variant="text" color="error" disabled={disabled} onClick={handleRemove} sx={{ borderRadius: 999 }}>
              Remove image
            </Button>
          )}
        </Stack>

        <input ref={fileInputRef} type="file" accept={ACCEPT_ATTRIBUTE} hidden onChange={handleFileSelected} />
      </Stack>

      <Typography variant="caption" color="text.secondary">
        JPEG, PNG, or WebP — up to 5MB. Uploaded when you save this recipe.
      </Typography>

      {pickerError && <Alert severity="error">{pickerError}</Alert>}
    </Stack>
  );
}
