"use client";

import { useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Chip from "@mui/material/Chip";
import Pagination from "@mui/material/Pagination";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import Typography from "@mui/material/Typography";
import { PageLoader } from "@/components/common/PageLoader";
import { getErrorMessage } from "@/lib/http/api-error";
import {
  FLAG_REASON_LABELS,
  listFlaggedMembers,
  type FlaggedMember,
  type MemberFlagReason,
  type PageMeta,
} from "@/lib/activity/activity-service";

const PAGE_SIZE = 20;

/** Over 280 lb and low carbs send the URGENT email; under 125 lb on Lose is a message only. */
const URGENT_REASONS: ReadonlySet<MemberFlagReason> = new Set(["OVER_WEIGHT_LIMIT", "LOW_CARBS"]);

const dateFormatter = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

type ListState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "success"; members: FlaggedMember[]; meta: PageMeta };

function memberName(member: FlaggedMember): string | null {
  const name = [member.firstName, member.lastName].filter(Boolean).join(" ");
  return name || null;
}

/**
 * Members currently flagged for a call. Read-only: a flag never holds her plan, and it clears by
 * itself when her saved numbers no longer meet a flag rule.
 */
export function FlaggedMembersView() {
  const [page, setPage] = useState(1);
  const [state, setState] = useState<ListState>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    listFlaggedMembers(page, PAGE_SIZE)
      .then(({ members, meta }) => {
        if (!cancelled) setState({ status: "success", members, meta });
      })
      .catch((error) => {
        if (!cancelled) setState({ status: "error", message: getErrorMessage(error, "Could not load flagged members.") });
      });
    return () => {
      cancelled = true;
    };
  }, [page]);

  return (
    <Paper variant="outlined" sx={{ borderRadius: "16px", overflow: "hidden" }}>
      <Box sx={{ p: 3 }}>
        <Typography variant="h6" sx={{ fontWeight: 700 }}>
          Flagged Members
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Each member has her plan and was shown a message to book a call. Over 280 lb and carbs under 130 g also sent you
          an URGENT email.
        </Typography>
      </Box>

      {state.status === "loading" && <PageLoader size="medium" />}

      {state.status === "error" && (
        <Box sx={{ p: 3 }}>
          <Alert severity="error">{state.message}</Alert>
        </Box>
      )}

      {state.status === "success" && state.members.length === 0 && (
        <Box sx={{ p: 6, textAlign: "center" }}>
          <Typography color="text.secondary">No members are flagged right now.</Typography>
        </Box>
      )}

      {state.status === "success" && state.members.length > 0 && (
        <TableContainer sx={{ overflowX: "auto" }}>
          <Table sx={{ minWidth: 860 }}>
            <TableHead>
              <TableRow>
                <TableCell>Member</TableCell>
                <TableCell>Why</TableCell>
                <TableCell align="right">Weight</TableCell>
                <TableCell>Goal</TableCell>
                <TableCell align="right">Calorie tier</TableCell>
                <TableCell>Carbs</TableCell>
                <TableCell>Flagged on</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {state.members.map((member) => (
                <TableRow key={member.userId} hover>
                  <TableCell>
                    <Typography variant="body2" sx={{ fontWeight: 600 }}>
                      {memberName(member) ?? "—"}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {member.email}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    <Stack direction="row" sx={{ flexWrap: "wrap", gap: 0.5 }}>
                      {member.reasons.map((reason) => (
                        <Chip
                          key={reason}
                          size="small"
                          label={FLAG_REASON_LABELS[reason]}
                          color={URGENT_REASONS.has(reason) ? "error" : "warning"}
                          variant={URGENT_REASONS.has(reason) ? "filled" : "outlined"}
                        />
                      ))}
                    </Stack>
                  </TableCell>
                  <TableCell align="right">{member.weightLb} lb</TableCell>
                  <TableCell>{member.goalName}</TableCell>
                  <TableCell align="right">{member.calories.toLocaleString()}</TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>
                    {member.carbsMinG}–{member.carbsMaxG} g
                  </TableCell>
                  <TableCell sx={{ whiteSpace: "nowrap" }}>{dateFormatter.format(new Date(member.flaggedAt))}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {state.status === "success" && state.meta.totalPages > 1 && (
        <Stack sx={{ alignItems: "center", py: 3 }}>
          <Pagination
            count={state.meta.totalPages}
            page={page}
            onChange={(_event, value) => {
              setState({ status: "loading" });
              setPage(value);
            }}
            color="primary"
            shape="rounded"
          />
        </Stack>
      )}
    </Paper>
  );
}
