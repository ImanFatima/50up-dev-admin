"use client";

import CssBaseline from "@mui/material/CssBaseline";
import { ThemeProvider } from "@mui/material/styles";
import { AppRouterCacheProvider } from "@mui/material-nextjs/v15-appRouter";
import { theme } from "@/theme/theme";

/**
 * Client-only boundary for MUI's theme. The theme object (createTheme's
 * output) contains functions (e.g. breakpoints.up), which cannot be
 * serialized across the Server -> Client Component boundary — so it must be
 * created inside a Client Component rather than passed in as a prop from the
 * (Server Component) root layout.
 */
export function ThemeRegistry({ children }: { children: React.ReactNode }) {
  return (
    <AppRouterCacheProvider>
      <ThemeProvider theme={theme}>
        <CssBaseline />
        {children}
      </ThemeProvider>
    </AppRouterCacheProvider>
  );
}
