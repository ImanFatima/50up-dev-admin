import BarChartOutlinedIcon from "@mui/icons-material/BarChartOutlined";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

interface EmptyChartStateProps {
  message: string;
}

/** Dropped into a chart card body when the backend doesn't provide that data yet. */
export function EmptyChartState({ message }: EmptyChartStateProps) {
  return (
    <Stack
      spacing={1}
      sx={{
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        minHeight: 240,
        color: "text.secondary",
      }}
    >
      <BarChartOutlinedIcon sx={{ fontSize: 28 }} />
      <Typography variant="body2" color="text.secondary">
        {message}
      </Typography>
    </Stack>
  );
}
