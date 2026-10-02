import AddIcon from "@mui/icons-material/Add";
import CloseIcon from "@mui/icons-material/Close";
import IconButton from "@mui/material/IconButton";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import type { Category } from "@/types/category";

interface IngredientItemRowProps {
  name: string;
  categoryId: string;
  categories: Category[];
  categoriesLoading: boolean;
  disabled: boolean;
  onNameChange: (name: string) => void;
  onCategoryChange: (categoryId: string) => void;
  onAddCategory: () => void;
  onRemove: () => void;
}

const NAME_MAX_LENGTH = 150;

export function IngredientItemRow({
  name,
  categoryId,
  categories,
  categoriesLoading,
  disabled,
  onNameChange,
  onCategoryChange,
  onAddCategory,
  onRemove,
}: IngredientItemRowProps) {
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: "flex-start" }}>
      <TextField
        label="Ingredient name"
        value={name}
        onChange={(event) => onNameChange(event.target.value)}
        slotProps={{ htmlInput: { maxLength: NAME_MAX_LENGTH } }}
        disabled={disabled}
        size="small"
        fullWidth
      />
      <TextField
        select
        label="Category"
        value={categoryId}
        onChange={(event) => onCategoryChange(event.target.value)}
        disabled={disabled || categoriesLoading}
        size="small"
        fullWidth
        slotProps={{
          select: {
            displayEmpty: true,
          },
          // An empty string value never triggers the label's normal shrink
          // logic, so on blur it re-centers and overlaps the "Select a
          // category" placeholder text — force it to stay shrunk always.
          inputLabel: {
            shrink: true,
          },
        }}
      >
        <MenuItem value="" disabled>
          {categoriesLoading ? "Loading categories…" : "Select a category"}
        </MenuItem>
        {categories.map((category) => (
          <MenuItem key={category.id} value={category.id}>
            {category.name}
          </MenuItem>
        ))}
      </TextField>
      <Tooltip title="Add category">
        <IconButton aria-label="Add category" onClick={onAddCategory} disabled={disabled} size="small" sx={{ mt: 0.5 }}>
          <AddIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <IconButton aria-label="Remove ingredient" onClick={onRemove} disabled={disabled} size="small" sx={{ mt: 0.5 }}>
        <CloseIcon fontSize="small" />
      </IconButton>
    </Stack>
  );
}
