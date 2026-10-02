import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import type { IngredientRecord } from "@/types/grocery";

interface IngredientRecordCardProps {
  record: IngredientRecord;
  /** Resolved from the ingredient's categoryId — undefined if that category can't be found (e.g. since deactivated). */
  categoryLabel?: string;
  onEdit: (record: IngredientRecord) => void;
  onRequestDelete: (record: IngredientRecord) => void;
}

function formatRecordDate(iso: string): string {
  const date = new Date(iso);
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${day}-${month}-${date.getFullYear()}`;
}

/** Every record is now exactly one ingredient — the card shows that ingredient directly rather than a title over a list of many. */
export function IngredientRecordCard({ record, categoryLabel, onEdit, onRequestDelete }: IngredientRecordCardProps) {
  const ingredient = record.items[0];

  return (
    <Paper variant="outlined" sx={{ borderRadius: "16px", p: 3 }}>
      <Stack spacing={2}>
        <Stack spacing={0.5}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
            <Typography sx={{ fontWeight: 700 }}>{ingredient?.name ?? record.title}</Typography>
            {ingredient?.status === "INACTIVE" && <Chip label="Inactive" size="small" variant="outlined" />}
          </Stack>
          {categoryLabel && <Chip label={categoryLabel} size="small" variant="outlined" sx={{ alignSelf: "flex-start" }} />}
          <Typography variant="caption" color="text.secondary" sx={{ letterSpacing: 0.4 }}>
            CREATED {formatRecordDate(record.createdAt)}
          </Typography>
        </Stack>

        <Stack direction="row" spacing={1.5}>
          <Button
            fullWidth
            variant="outlined"
            color="inherit"
            startIcon={<EditOutlinedIcon fontSize="small" />}
            onClick={() => onEdit(record)}
            sx={{ borderRadius: "12px", justifyContent: "center" }}
          >
            Edit
          </Button>
          <Tooltip title="Delete">
            <IconButton
              color="error"
              onClick={() => onRequestDelete(record)}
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
