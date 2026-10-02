import Stack from "@mui/material/Stack";
import { LoadingSpinner, type LoadingSpinnerSize } from "@/components/common/LoadingSpinner";

interface PageLoaderProps {
  /** Use "100dvh" for a full-viewport gate (e.g. auth check), a fixed px value for a section/panel load. */
  minHeight?: number | string;
  size?: LoadingSpinnerSize;
}

/** Centers a LoadingSpinner in the available space — for a whole page, a panel, or a Suspense fallback. */
export function PageLoader({ minHeight = 240, size = "large" }: PageLoaderProps) {
  return (
    <Stack sx={{ alignItems: "center", justifyContent: "center", minHeight, py: 6 }}>
      <LoadingSpinner size={size} />
    </Stack>
  );
}
