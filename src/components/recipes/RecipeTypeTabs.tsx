import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutlineOutlined";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import SelectAllOutlinedIcon from "@mui/icons-material/SelectAllOutlined";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import { statCardTokens } from "@/theme/theme";

export type RecipeTypeFilter = "all" | "recipe" | "addon";

interface RecipeTypeTabsProps {
  value: RecipeTypeFilter;
  onChange: (value: RecipeTypeFilter) => void;
}

const selectedSx = {
  borderRadius: "14px !important",
  border: "none !important",
  px: 2.5,
  py: 1,
  textTransform: "none",
  fontWeight: 600,
  color: "text.secondary",
  "&.Mui-selected": {
    bgcolor: statCardTokens.badgeBackground,
    color: "text.primary",
    "&:hover": { bgcolor: statCardTokens.badgeBackground },
  },
} as const;

/** Filters the recipe list by `isAddon` — "all" omits the query param entirely, matching prior (pre-add-on) behavior. */
export function RecipeTypeTabs({ value, onChange }: RecipeTypeTabsProps) {
  return (
    <ToggleButtonGroup
      value={value}
      exclusive
      onChange={(_event, next: RecipeTypeFilter | null) => {
        if (next) onChange(next);
      }}
      aria-label="Recipe type"
      sx={{ gap: 1 }}
    >
      <ToggleButton value="all" aria-label="All recipes and add-ons" sx={selectedSx}>
        <SelectAllOutlinedIcon fontSize="small" sx={{ mr: 1 }} />
        All
      </ToggleButton>
      <ToggleButton value="recipe" aria-label="Recipes only" sx={selectedSx}>
        <MenuBookOutlinedIcon fontSize="small" sx={{ mr: 1 }} />
        Recipes
      </ToggleButton>
      <ToggleButton value="addon" aria-label="Add-ons only" sx={selectedSx}>
        <AddCircleOutlineIcon fontSize="small" sx={{ mr: 1 }} />
        Add-ons
      </ToggleButton>
    </ToggleButtonGroup>
  );
}
