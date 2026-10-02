import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import DeleteOutlinedIcon from "@mui/icons-material/DeleteOutlined";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import IconButton from "@mui/material/IconButton";
import InsightsOutlinedIcon from "@mui/icons-material/InsightsOutlined";
import NextLink from "next/link";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Switch from "@mui/material/Switch";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { REPEAT_FREQUENCY_LABELS, type SurveyQuestion } from "@/types/survey-question";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

interface SurveyQuestionRowProps {
  question: SurveyQuestion;
  isBusy: boolean;
  onEdit: (question: SurveyQuestion) => void;
  onSetLive: (question: SurveyQuestion, isLive: boolean) => void;
  onRequestDelete: (question: SurveyQuestion) => void;
}

const circleButtonSx = {
  border: "1px solid",
  borderColor: "divider",
} as const;

export function SurveyQuestionRow({ question, isBusy, onEdit, onSetLive, onRequestDelete }: SurveyQuestionRowProps) {
  return (
    <Paper
      variant="outlined"
      sx={{ borderRadius: "16px", px: 3, py: 1.5, display: "flex", alignItems: "center", gap: 2 }}
    >
      <Stack spacing={0.5} sx={{ flex: 1, minWidth: 0 }}>
        <Typography>{question.text}</Typography>
        <Stack direction="row" spacing={1} sx={{ flexWrap: "wrap" }}>
          <Chip label={question.category} size="small" variant="outlined" />
          <Chip label={REPEAT_FREQUENCY_LABELS[question.repeatFrequency]} size="small" variant="outlined" />
        </Stack>
      </Stack>

      {isBusy ? (
        <Box sx={{ display: "inline-flex", alignItems: "center", justifyContent: "center", width: 40, height: 40 }}>
          <LoadingSpinner size="small" />
        </Box>
      ) : (
        <Stack direction="row" spacing={0.75} sx={{ alignItems: "center", flexShrink: 0 }}>
          <Typography variant="caption" color="text.secondary">
            {question.isLive ? "Live" : "Draft"}
          </Typography>
          <Tooltip title={question.isLive ? "Hide from survey" : "Publish to survey"}>
            <Switch
              size="small"
              checked={question.isLive}
              onChange={(event) => onSetLive(question, event.target.checked)}
              slotProps={{
                input: {
                  "aria-label": question.isLive
                    ? `Hide "${question.text}" from the survey`
                    : `Publish "${question.text}" to the survey`,
                },
              }}
              color="primary"
            />
          </Tooltip>
        </Stack>
      )}

      <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
        <Tooltip title="View Analytics">
          <IconButton
            size="small"
            sx={circleButtonSx}
            component={NextLink}
            href={`/growing-up/${question.id}`}
            aria-label={`View analytics for "${question.text}"`}
          >
            <InsightsOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Edit">
          <IconButton size="small" sx={circleButtonSx} onClick={() => onEdit(question)} disabled={isBusy}>
            <EditOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
        <Tooltip title="Delete">
          <IconButton
            size="small"
            color="error"
            sx={circleButtonSx}
            onClick={() => onRequestDelete(question)}
            disabled={isBusy}
          >
            <DeleteOutlinedIcon fontSize="small" />
          </IconButton>
        </Tooltip>
      </Stack>
    </Paper>
  );
}
