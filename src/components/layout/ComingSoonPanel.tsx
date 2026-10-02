import ConstructionOutlinedIcon from "@mui/icons-material/ConstructionOutlined";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

interface ComingSoonPanelProps {
  title: string;
}

/** Placeholder body for sidebar sections that don't have a screen built yet. */
export function ComingSoonPanel({ title }: ComingSoonPanelProps) {
  return (
    <Paper
      variant="outlined"
      sx={{
        borderRadius: "16px",
        p: 6,
        display: "flex",
        justifyContent: "center",
      }}
    >
      <Stack spacing={1.5} sx={{ alignItems: "center", textAlign: "center", maxWidth: 360 }}>
        <ConstructionOutlinedIcon sx={{ fontSize: 32, color: "text.secondary" }} />
        <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
          {title} is coming soon
        </Typography>
        <Typography variant="body2" color="text.secondary">
          This section hasn&apos;t been built yet. Check back once it&apos;s ready.
        </Typography>
      </Stack>
    </Paper>
  );
}
