import Button from "@mui/material/Button";
import HistoryOutlinedIcon from "@mui/icons-material/HistoryOutlined";
import Stack from "@mui/material/Stack";
import Table from "@mui/material/Table";
import TableBody from "@mui/material/TableBody";
import TableCell from "@mui/material/TableCell";
import TableContainer from "@mui/material/TableContainer";
import TableHead from "@mui/material/TableHead";
import TableRow from "@mui/material/TableRow";
import TableSortLabel from "@mui/material/TableSortLabel";
import Typography from "@mui/material/Typography";
import type { AuthUser } from "@/types/auth";
import type { SortOrder, UsersSortBy } from "@/lib/users/users-service";
import { UserStatusChip } from "@/components/users/UserStatusChip";
import { UserStatusToggle } from "@/components/users/UserStatusToggle";
import { UserVerificationChip } from "@/components/users/UserVerificationChip";
import { VerifyEmailAction } from "@/components/users/VerifyEmailAction";

interface UsersTableProps {
  users: AuthUser[];
  /** 0-based offset of the first row on the current page, used to number rows sequentially across pages. */
  startIndex: number;
  sortBy: UsersSortBy;
  sortOrder: SortOrder;
  onSortChange: (field: UsersSortBy) => void;
  busyUserId: string | null;
  onActivate: (user: AuthUser) => void;
  onRequestDeactivate: (user: AuthUser) => void;
  verifyingUserId: string | null;
  onVerifyEmail: (user: AuthUser) => void;
  /** Opens her activity checklist history (view-only). */
  onViewActivity: (user: AuthUser) => void;
}

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

function SortableHeaderCell({
  label,
  field,
  sortBy,
  sortOrder,
  onSortChange,
}: {
  label: string;
  field: UsersSortBy;
  sortBy: UsersSortBy;
  sortOrder: SortOrder;
  onSortChange: (field: UsersSortBy) => void;
}) {
  return (
    <TableCell sortDirection={sortBy === field ? sortOrder : false}>
      <TableSortLabel
        active={sortBy === field}
        direction={sortBy === field ? sortOrder : "asc"}
        onClick={() => onSortChange(field)}
      >
        {label}
      </TableSortLabel>
    </TableCell>
  );
}

export function UsersTable({
  users,
  startIndex,
  sortBy,
  sortOrder,
  onSortChange,
  busyUserId,
  onActivate,
  onRequestDeactivate,
  verifyingUserId,
  onVerifyEmail,
  onViewActivity,
}: UsersTableProps) {
  return (
    <TableContainer sx={{ overflowX: "auto" }}>
      <Table sx={{ minWidth: 920 }}>
        <TableHead>
          <TableRow>
            <TableCell>User ID</TableCell>
            <TableCell>Name</TableCell>
            <SortableHeaderCell
              label="Email"
              field="email"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSortChange={onSortChange}
            />
            <SortableHeaderCell
              label="Phone"
              field="phone"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSortChange={onSortChange}
            />
            <TableCell>Status</TableCell>
            <TableCell>Verification</TableCell>
            <SortableHeaderCell
              label="Joined"
              field="createdAt"
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSortChange={onSortChange}
            />
            <TableCell>Activity</TableCell>
            <TableCell align="right">Active</TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {users.map((user, index) => (
            <TableRow key={user.id} hover>
              <TableCell>
                <Typography variant="body2" color="text.secondary">
                  {startIndex + index + 1}
                </Typography>
              </TableCell>
              <TableCell>
                {user.userName ?? (
                  <Typography variant="body2" color="text.secondary">
                    —
                  </Typography>
                )}
              </TableCell>
              <TableCell>{user.email}</TableCell>
              <TableCell>{user.phone}</TableCell>
              <TableCell>
                <UserStatusChip status={user.status} />
              </TableCell>
              <TableCell>
                <Stack direction="row" spacing={0.5} sx={{ alignItems: "center" }}>
                  <UserVerificationChip isEmailVerified={user.isEmailVerified} />
                  {!user.isEmailVerified && (
                    <VerifyEmailAction
                      user={user}
                      isBusy={verifyingUserId === user.id}
                      onVerify={onVerifyEmail}
                    />
                  )}
                </Stack>
              </TableCell>
              <TableCell>{dateFormatter.format(new Date(user.createdAt))}</TableCell>
              <TableCell>
                <Button
                  size="small"
                  startIcon={<HistoryOutlinedIcon fontSize="small" />}
                  onClick={() => onViewActivity(user)}
                  sx={{ whiteSpace: "nowrap" }}
                >
                  History
                </Button>
              </TableCell>
              <TableCell align="right">
                <UserStatusToggle
                  user={user}
                  isBusy={busyUserId === user.id}
                  onActivate={onActivate}
                  onRequestDeactivate={onRequestDeactivate}
                />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
