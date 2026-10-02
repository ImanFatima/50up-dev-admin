import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Image from "next/image";

interface AuthShellProps {
  children: React.ReactNode;
}

/**
 * Shared page shell for the auth flows (login, forgot password): logo above
 * a centered card, matching the Figma design.
 *
 * The logo file isn't available yet — drop it at `public/logo.png` (a
 * transparent PNG or SVG, roughly 3:2 ratio works best) and it will appear
 * here automatically.
 */
export function AuthShell({ children }: AuthShellProps) {
  return (
    <Box
      component="main"
      sx={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        bgcolor: "background.default",
        px: 2,
        py: { xs: 6, sm: 8 },
      }}
    >
      <Box sx={{ mb: { xs: 3, sm: 4 }, width: 220, maxWidth: "70%" }}>
        <Image
          src="/logo.png"
          alt="Fettle Planning System"
          width={300}
          height={200}
          priority
          style={{ width: "100%", height: "auto" }}
        />
      </Box>

      <Paper
        elevation={0}
        sx={{
          width: "100%",
          maxWidth: 440,
          borderRadius: "20px",
          border: "1px solid",
          borderColor: "divider",
          boxShadow: "0 24px 60px -24px rgba(30, 30, 20, 0.18)",
          p: { xs: 3.5, sm: 5 },
        }}
      >
        {children}
      </Paper>
    </Box>
  );
}
