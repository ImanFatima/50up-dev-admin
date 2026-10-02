import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import ContentCopyOutlinedIcon from "@mui/icons-material/ContentCopyOutlined";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import IconButton from "@mui/material/IconButton";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import type { RecipeListItem } from "@/types/recipe";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

interface RecipeCardProps {
  recipe: RecipeListItem;
  onEdit: (recipe: RecipeListItem) => void;
  onRequestDelete: (recipe: RecipeListItem) => void;
  onDuplicate: (recipe: RecipeListItem) => void;
  isDuplicating?: boolean;
  /** True while the full recipe detail is being fetched for the edit dialog (the list row doesn't carry enough data to edit directly). */
  isEditLoading?: boolean;
}

function MacroPill({ label, value }: { label: string; value: number }) {
  return (
    <Paper
      variant="outlined"
      sx={{ flex: 1, textAlign: "center", py: 1, borderRadius: "10px" }}
    >
      <Typography variant="caption" color="text.secondary" sx={{ display: "block" }}>
        {label}
      </Typography>
      <Typography sx={{ fontWeight: 700, fontSize: 14 }}>{value}g</Typography>
    </Paper>
  );
}

export function RecipeCard({
  recipe,
  onEdit,
  onRequestDelete,
  onDuplicate,
  isDuplicating = false,
  isEditLoading = false,
}: RecipeCardProps) {
  return (
    <Paper variant="outlined" sx={{ borderRadius: "16px", p: 3 }}>
      <Stack spacing={1.5}>
        <Box
          sx={{
            aspectRatio: "16 / 9",
            borderRadius: "12px",
            overflow: "hidden",
            bgcolor: "action.hover",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {recipe.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- hotlinked directly from Google Drive, an arbitrary external domain that can't be pre-registered with next/image
            <img
              src={recipe.imageUrl}
              alt={recipe.name}
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
            />
          ) : (
            <ImageOutlinedIcon color="disabled" fontSize="large" />
          )}
        </Box>

        <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
          {recipe.categories.length > 0 && (
            <Typography variant="caption" color="text.secondary" sx={{ letterSpacing: 0.5, fontWeight: 700 }}>
              {recipe.categories.map((category) => category.name).join(" • ").toUpperCase()}
            </Typography>
          )}
          {recipe.isAddon && <Chip label="Add-on" size="small" color="primary" variant="outlined" />}
        </Stack>
        <Typography sx={{ fontWeight: 700 }}>{recipe.name}</Typography>

        <Stack direction="row" sx={{ alignItems: "baseline", gap: 0.5 }}>
          <Typography sx={{ fontWeight: 800, fontSize: 24 }}>{recipe.kcal}</Typography>
          <Typography variant="caption" color="text.secondary">
            kcal
          </Typography>
        </Stack>

        <Stack direction="row" spacing={1}>
          <MacroPill label="P" value={recipe.protein} />
          <MacroPill label="C" value={recipe.carbs} />
          <MacroPill label="F" value={recipe.fat} />
        </Stack>

        <Stack direction="row" spacing={1.5}>
          <Button
            fullWidth
            variant="outlined"
            color="inherit"
            startIcon={isEditLoading ? <LoadingSpinner size="small" /> : <EditOutlinedIcon fontSize="small" />}
            onClick={() => onEdit(recipe)}
            disabled={isEditLoading}
            sx={{ borderRadius: "12px", justifyContent: "center" }}
          >
            Edit
          </Button>
          <Tooltip title="Duplicate">
            <IconButton
              color="inherit"
              onClick={() => onDuplicate(recipe)}
              disabled={isDuplicating}
              aria-label={`Duplicate ${recipe.name}`}
              sx={{ border: "1px solid", borderColor: "divider" }}
            >
              {isDuplicating ? <LoadingSpinner size="small" /> : <ContentCopyOutlinedIcon fontSize="small" />}
            </IconButton>
          </Tooltip>
          <Tooltip title="Delete">
            <IconButton
              color="error"
              onClick={() => onRequestDelete(recipe)}
              aria-label={`Delete ${recipe.name}`}
              sx={{ border: "1px solid", borderColor: "divider" }}
            >
              <DeleteOutlinedIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Stack>
      </Stack>
    </Paper>
  );
}
