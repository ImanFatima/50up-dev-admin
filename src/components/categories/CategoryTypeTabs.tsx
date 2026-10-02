import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutlineOutlined";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import ShoppingBasketOutlinedIcon from "@mui/icons-material/ShoppingBasketOutlined";
import ToggleButton from "@mui/material/ToggleButton";
import ToggleButtonGroup from "@mui/material/ToggleButtonGroup";
import type { CategoryType } from "@/types/category";
import { statCardTokens } from "@/theme/theme";

interface CategoryTypeTabsProps {
  value: CategoryType;
  onChange: (value: CategoryType) => void;
}

// Same peach badge tone as the stat-card icons, so the active tab matches
// the rest of the Category page instead of the sidebar's olive green.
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

export function CategoryTypeTabs({ value, onChange }: CategoryTypeTabsProps) {
  return (
    <ToggleButtonGroup
      value={value}
      exclusive
      onChange={(_event, next: CategoryType | null) => {
        if (next) onChange(next);
      }}
      aria-label="Category type"
      sx={{ gap: 1 }}
    >
      <ToggleButton value="RECIPE" aria-label="Recipe categories" sx={selectedSx}>
        <MenuBookOutlinedIcon fontSize="small" sx={{ mr: 1 }} />
        Recipes
      </ToggleButton>
      <ToggleButton value="GROCERY" aria-label="Grocery categories" sx={selectedSx}>
        <ShoppingBasketOutlinedIcon fontSize="small" sx={{ mr: 1 }} />
        Grocery / Ingredients List
      </ToggleButton>
      <ToggleButton value="ADDON" aria-label="Add-on categories" sx={selectedSx}>
        <AddCircleOutlineIcon fontSize="small" sx={{ mr: 1 }} />
        Add-ons
      </ToggleButton>
    </ToggleButtonGroup>
  );
}
