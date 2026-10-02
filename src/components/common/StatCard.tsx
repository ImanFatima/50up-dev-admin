import Box from "@mui/material/Box";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import type { SvgIconComponent } from "@mui/icons-material";
import { statCardTokens } from "@/theme/theme";

interface StatCardProps {
  label: string;
  icon: SvgIconComponent;
  /** null renders an honest "no data yet" placeholder instead of a fabricated number. */
  value: number | null;
}

export function StatCard({ label, icon: Icon, value }: StatCardProps) {
  const display = value === null ? "—" : value.toString().padStart(2, "0");

  return (
    <Paper
      variant="outlined"
      sx={{
        flex: "1 1 220px",
        minWidth: 220,
        borderRadius: "16px",
        p: 2.5,
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 2,
      }}
    >
      <Stack direction="row" spacing={1.5} sx={{ alignItems: "center", minWidth: 0 }}>
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: "12px",
            bgcolor: statCardTokens.badgeBackground,
            color: statCardTokens.badgeIcon,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          <Icon fontSize="small" />
        </Box>
        <Typography sx={{ fontWeight: 500 }} noWrap>
          {label}
        </Typography>
      </Stack>

      {value === null ? (
        <Tooltip title="No data yet">
          <Typography variant="h5" sx={{ fontWeight: 800, color: "text.secondary" }}>
            {display}
          </Typography>
        </Tooltip>
      ) : (
        <Typography variant="h5" sx={{ fontWeight: 800 }}>
          {display}
        </Typography>
      )}
    </Paper>
  );
}
