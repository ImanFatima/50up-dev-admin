import CategoryOutlinedIcon from "@mui/icons-material/CategoryOutlined";
import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import FlagOutlinedIcon from "@mui/icons-material/FlagOutlined";
import MenuBookOutlinedIcon from "@mui/icons-material/MenuBookOutlined";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import ShoppingBasketOutlinedIcon from "@mui/icons-material/ShoppingBasketOutlined";
import TrendingUpOutlinedIcon from "@mui/icons-material/TrendingUpOutlined";
import type { SvgIconComponent } from "@mui/icons-material";

export interface AdminNavItem {
  label: string;
  href: string;
  icon: SvgIconComponent;
}

export const adminNavItems: AdminNavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: DashboardOutlinedIcon },
  { label: "Users", href: "/users", icon: PeopleAltOutlinedIcon },
  { label: "Flagged Members", href: "/flagged-members", icon: FlagOutlinedIcon },
  { label: "Recipes", href: "/recipes", icon: MenuBookOutlinedIcon },
  { label: "Ingredients List", href: "/grocery-list", icon: ShoppingBasketOutlinedIcon },
  { label: "Category", href: "/category", icon: CategoryOutlinedIcon },
  { label: "Growing UP", href: "/growing-up", icon: TrendingUpOutlinedIcon },
  { label: "Settings", href: "/settings/integrations", icon: SettingsOutlinedIcon },
];
