import AddIcon from "@mui/icons-material/Add";
import Button from "@mui/material/Button";
import CloseIcon from "@mui/icons-material/Close";
import IconButton from "@mui/material/IconButton";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";

export interface OptionRowState {
  key: string;
  label: string;
}

interface SurveyQuestionOptionsFieldProps {
  options: OptionRowState[];
  disabled: boolean;
  onChange: (options: OptionRowState[]) => void;
}

const OPTION_MAX_LENGTH = 200;

/** MCQ questions require at least 2 options — enforced by the parent form on submit, not here. */
export function SurveyQuestionOptionsField({ options, disabled, onChange }: SurveyQuestionOptionsFieldProps) {
  function updateOption(key: string, label: string) {
    onChange(options.map((option) => (option.key === key ? { ...option, label } : option)));
  }

  function removeOption(key: string) {
    onChange(options.filter((option) => option.key !== key));
  }

  function addOption() {
    onChange([...options, { key: crypto.randomUUID(), label: "" }]);
  }

  return (
    <Stack spacing={1}>
      <Typography variant="caption" color="text.secondary">
        Options (at least 2 required)
      </Typography>
      {options.map((option, index) => (
        <Stack key={option.key} direction="row" spacing={1} sx={{ alignItems: "center" }}>
          <TextField
            label={`Option ${index + 1}`}
            value={option.label}
            onChange={(event) => updateOption(option.key, event.target.value)}
            slotProps={{ htmlInput: { maxLength: OPTION_MAX_LENGTH } }}
            disabled={disabled}
            size="small"
            fullWidth
          />
          <IconButton
            aria-label={`Remove option ${index + 1}`}
            onClick={() => removeOption(option.key)}
            disabled={disabled}
            size="small"
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </Stack>
      ))}
      <Button startIcon={<AddIcon />} onClick={addOption} disabled={disabled} sx={{ alignSelf: "flex-start" }}>
        Add option
      </Button>
    </Stack>
  );
}
