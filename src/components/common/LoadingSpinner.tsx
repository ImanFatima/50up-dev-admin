import CircularProgress, { type CircularProgressProps } from "@mui/material/CircularProgress";

export type LoadingSpinnerSize = "small" | "medium" | "large";

const SIZE_PX: Record<LoadingSpinnerSize, number> = {
  small: 20,
  medium: 40,
  large: 56,
};

interface LoadingSpinnerProps extends Omit<CircularProgressProps, "size"> {
  /** small: inline in buttons/rows. medium: section/panel loads. large: full-page gates. */
  size?: LoadingSpinnerSize;
}

/**
 * The single spinner used everywhere in the app — loading a list, saving a
 * form, or gating a protected page — so busy states look and feel the same
 * throughout instead of every screen picking its own CircularProgress size.
 */
export function LoadingSpinner({ size = "medium", ...props }: LoadingSpinnerProps) {
  return <CircularProgress size={SIZE_PX[size]} {...props} />;
}
