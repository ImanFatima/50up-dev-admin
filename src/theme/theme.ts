import { createTheme } from "@mui/material/styles";

// Palette sampled from the Figma login design: a muted sage/olive accent
// against warm off-white surfaces and charcoal text.
export const theme = createTheme({
  palette: {
    primary: {
      main: "#C3CC8E",
      dark: "#AFB979",
      light: "#D3DAAC",
      contrastText: "#3A3A32",
    },
    background: {
      default: "#FDFDFB",
      paper: "#FFFFFF",
    },
    text: {
      primary: "#3A3A3A",
      secondary: "#6B6B6B",
    },
    divider: "#E7E7E2",
  },
  shape: {
    borderRadius: 12,
  },
  typography: {
    fontFamily: "var(--font-inter), Arial, sans-serif",
    h1: { fontWeight: 700 },
    h2: { fontWeight: 700 },
  },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          textTransform: "none",
          fontWeight: 700,
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: {
          backgroundColor: "#FFFFFF",
        },
        notchedOutline: {
          borderColor: "#E2E2DC",
        },
      },
    },
    MuiTableCell: {
      styleOverrides: {
        // Distinguishes header labels (e.g. "ID", "Name") from the data rows
        // below them — otherwise a plain header row can read as just another
        // (empty-looking) row rather than column labels.
        head: ({ theme }) => ({
          fontWeight: 700,
          color: theme.palette.text.secondary,
          backgroundColor: theme.palette.action.hover,
          borderBottom: `2px solid ${theme.palette.divider}`,
        }),
      },
    },
  },
});

/**
 * Shared design tokens outside the MUI palette (used for the stat-card icon
 * badges across the admin pages). Kept centralized here rather than as
 * scattered magic hex values in individual components.
 */
export const statCardTokens = {
  badgeBackground: "#FBE8D4",
  badgeIcon: "#E8974A",
};
