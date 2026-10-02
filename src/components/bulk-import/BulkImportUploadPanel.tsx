"use client";

import { useRef, useState, type ChangeEvent, type MouseEvent } from "react";
import Alert from "@mui/material/Alert";
import Button from "@mui/material/Button";
import ArrowDropDownIcon from "@mui/icons-material/ArrowDropDown";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import InsertDriveFileOutlinedIcon from "@mui/icons-material/InsertDriveFileOutlined";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import UploadFileOutlinedIcon from "@mui/icons-material/UploadFileOutlined";
import { ApiError } from "@/lib/http/api-error";
import {
  downloadBulkImportTemplate,
  exportBulkImportRecipes,
  uploadBulkImportFile,
  type BulkImportExportFormat,
} from "@/lib/bulk-import/bulk-import-service";
import { BULK_IMPORT_MAX_BYTES } from "@/types/bulk-import";
import { LoadingSpinner } from "@/components/common/LoadingSpinner";

interface BulkImportUploadPanelProps {
  onUploaded: (jobId: string) => void;
}

type DownloadKind = "template" | "export-csv" | "export-xlsx" | "export-pdf";

function validateFile(file: File): string | null {
  // The backend is the real gate on content validity — this only catches
  // the obviously-wrong-file case early so admins don't wait on an upload
  // that's certain to be rejected.
  if (!file.name.toLowerCase().endsWith(".csv")) {
    return "Only .csv files are accepted.";
  }
  if (file.size > BULK_IMPORT_MAX_BYTES) {
    return "File must be 20MB or smaller.";
  }
  return null;
}

export function BulkImportUploadPanel({ onUploaded }: BulkImportUploadPanelProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [pickerError, setPickerError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [downloadingKind, setDownloadingKind] = useState<DownloadKind | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [exportMenuAnchor, setExportMenuAnchor] = useState<HTMLElement | null>(null);

  function handleFileSelected(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const clientError = validateFile(file);
    if (clientError) {
      setPickerError(clientError);
      setSelectedFile(null);
      return;
    }

    setPickerError(null);
    setSelectedFile(file);
  }

  async function handleUpload() {
    if (!selectedFile) return;
    setIsUploading(true);
    setPickerError(null);
    try {
      const result = await uploadBulkImportFile(selectedFile);
      setSelectedFile(null);
      onUploaded(result.jobId);
    } catch (error) {
      setPickerError(error instanceof ApiError ? error.message : "Unable to upload the file.");
    } finally {
      setIsUploading(false);
    }
  }

  async function handleDownload(kind: DownloadKind) {
    setDownloadingKind(kind);
    setDownloadError(null);
    try {
      if (kind === "template") {
        await downloadBulkImportTemplate();
      } else {
        const format: BulkImportExportFormat =
          kind === "export-xlsx" ? "xlsx" : kind === "export-pdf" ? "pdf" : "csv";
        await exportBulkImportRecipes(format);
      }
    } catch (error) {
      setDownloadError(
        error instanceof ApiError
          ? error.message
          : `Unable to download the ${kind === "template" ? "template" : "export"}.`
      );
    } finally {
      setDownloadingKind(null);
    }
  }

  function handleExportMenuOpen(event: MouseEvent<HTMLElement>) {
    setExportMenuAnchor(event.currentTarget);
  }

  function handleExportMenuClose() {
    setExportMenuAnchor(null);
  }

  function handleExportSelect(kind: "export-csv" | "export-xlsx" | "export-pdf") {
    setExportMenuAnchor(null);
    handleDownload(kind);
  }

  const isExporting =
    downloadingKind === "export-csv" || downloadingKind === "export-xlsx" || downloadingKind === "export-pdf";

  return (
    <Paper variant="outlined" sx={{ borderRadius: "16px", p: 3 }}>
      <Stack spacing={2}>
        <Stack spacing={0.25}>
          <Typography sx={{ fontWeight: 700 }}>Bulk Import Recipes</Typography>
          <Typography variant="body2" color="text.secondary">
            Upload a .csv file with one row per recipe — categories comma-separated and
            ingredients packed into a single semicolon-separated column. Leave the{" "}
            <strong>id</strong> column blank to create a new recipe, or set it to an existing
            recipe&apos;s id to update it in place. Import runs in the background — you can leave
            this page while it processes.
          </Typography>
        </Stack>

        <Stack direction="row" spacing={2} sx={{ alignItems: "center", flexWrap: "wrap" }}>
          <Button
            variant="outlined"
            color="inherit"
            startIcon={<UploadFileOutlinedIcon />}
            disabled={isUploading}
            onClick={() => fileInputRef.current?.click()}
            sx={{ borderRadius: 999 }}
          >
            Choose file
          </Button>

          {selectedFile && (
            <Stack direction="row" spacing={1} sx={{ alignItems: "center", minWidth: 0 }}>
              <InsertDriveFileOutlinedIcon fontSize="small" color="action" />
              <Typography variant="body2" noWrap>
                {selectedFile.name}
              </Typography>
            </Stack>
          )}

          <Button
            variant="contained"
            disabled={!selectedFile || isUploading}
            onClick={handleUpload}
            sx={{ borderRadius: 999 }}
          >
            {isUploading ? <LoadingSpinner size="small" color="inherit" /> : "Upload & Start Import"}
          </Button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            hidden
            onChange={handleFileSelected}
          />
        </Stack>

        {pickerError && <Alert severity="error">{pickerError}</Alert>}

        <Stack
          direction="row"
          spacing={2}
          sx={{ alignItems: "center", flexWrap: "wrap", pt: 1, borderTop: 1, borderColor: "divider" }}
        >
          <Button
            variant="text"
            color="inherit"
            size="small"
            startIcon={
              downloadingKind === "template" ? (
                <LoadingSpinner size="small" color="inherit" />
              ) : (
                <DownloadOutlinedIcon />
              )
            }
            disabled={downloadingKind !== null}
            onClick={() => handleDownload("template")}
          >
            Download template
          </Button>

          <Button
            id="export-recipes-button"
            variant="text"
            color="inherit"
            size="small"
            startIcon={
              isExporting ? <LoadingSpinner size="small" color="inherit" /> : <DownloadOutlinedIcon />
            }
            endIcon={<ArrowDropDownIcon />}
            disabled={downloadingKind !== null}
            aria-haspopup="menu"
            aria-controls={exportMenuAnchor ? "export-recipes-menu" : undefined}
            aria-expanded={exportMenuAnchor ? "true" : undefined}
            onClick={handleExportMenuOpen}
          >
            Export recipes
          </Button>
          <Menu
            id="export-recipes-menu"
            anchorEl={exportMenuAnchor}
            open={Boolean(exportMenuAnchor)}
            onClose={handleExportMenuClose}
            slotProps={{ list: { "aria-labelledby": "export-recipes-button" } }}
          >
            <MenuItem onClick={() => handleExportSelect("export-csv")}>Export as CSV</MenuItem>
            <MenuItem onClick={() => handleExportSelect("export-xlsx")}>Export as Excel (.xlsx)</MenuItem>
            <MenuItem onClick={() => handleExportSelect("export-pdf")}>Export as PDF (read-only)</MenuItem>
          </Menu>
        </Stack>

        {downloadError && <Alert severity="error">{downloadError}</Alert>}
      </Stack>
    </Paper>
  );
}
