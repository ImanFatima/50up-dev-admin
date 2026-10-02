import Button from "@mui/material/Button";
import LinearProgress from "@mui/material/LinearProgress";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import type { BulkImportJob } from "@/types/bulk-import";
import { BulkImportJobStatusChip } from "@/components/bulk-import/BulkImportJobStatusChip";

interface BulkImportJobsTableProps {
  jobs: BulkImportJob[];
  onSelectJob: (job: BulkImportJob) => void;
}

const dateTimeFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export function BulkImportJobsTable({ jobs, onSelectJob }: BulkImportJobsTableProps) {
  return (
    <TableContainer sx={{ overflowX: "auto" }}>
      <Table sx={{ minWidth: 760 }}>
        <TableHead>
          <TableRow>
            <TableCell>File</TableCell>
            <TableCell>Status</TableCell>
            <TableCell>Progress</TableCell>
            <TableCell>Created</TableCell>
            <TableCell align="right">Items</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {jobs.map((job) => {
            const processed = job.completedItems + job.failedItems + job.skippedItems;
            const progressPercent = job.totalItems > 0 ? Math.round((processed / job.totalItems) * 100) : 0;
            return (
              <TableRow key={job.id} hover>
                <TableCell>{job.fileName}</TableCell>
                <TableCell>
                  <BulkImportJobStatusChip status={job.status} />
                </TableCell>
                <TableCell sx={{ minWidth: 160 }}>
                  <Stack spacing={0.5}>
                    <LinearProgress
                      variant="determinate"
                      value={progressPercent}
                      sx={{ height: 6, borderRadius: 999 }}
                    />
                    <Typography variant="caption" color="text.secondary">
                      {processed} / {job.totalItems}
                      {job.failedItems > 0 && ` · ${job.failedItems} failed`}
                    </Typography>
                  </Stack>
                </TableCell>
                <TableCell>{dateTimeFormatter.format(new Date(job.createdAt))}</TableCell>
                <TableCell align="right">
                  <Button size="small" onClick={() => onSelectJob(job)} sx={{ borderRadius: 999 }}>
                    View items
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
