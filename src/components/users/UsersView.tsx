"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import HighlightOffOutlinedIcon from "@mui/icons-material/HighlightOffOutlined";
import InputAdornment from "@mui/material/InputAdornment";
import Pagination from "@mui/material/Pagination";
import Paper from "@mui/material/Paper";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import SearchOutlinedIcon from "@mui/icons-material/SearchOutlined";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { useAuth } from "@/lib/auth/auth-context";
import { useDebouncedSearchInput } from "@/lib/hooks/use-debounced-search-input";
import {
  listUsers,
  updateUserStatus,
  verifyUserEmail,
  type ListUsersResult,
  type SortOrder,
  type UsersSortBy,
} from "@/lib/users/users-service";
import type { AuthUser, UserStatus } from "@/types/auth";
import { FeedbackSnackbar, type Feedback } from "@/components/common/FeedbackSnackbar";
import { StatCard } from "@/components/common/StatCard";
import { PageLoader } from "@/components/common/PageLoader";
import { UsersTable } from "@/components/users/UsersTable";
import { DeactivateUserDialog } from "@/components/users/DeactivateUserDialog";
import { MemberActivityHistoryDialog } from "@/components/users/MemberActivityHistoryDialog";

const PAGE_SIZE = 20;

type ListState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | ({ status: "success" } & ListUsersResult);

function parseSortBy(value: string | null): UsersSortBy {
  return value === "email" || value === "phone" ? value : "createdAt";
}

function parseSortOrder(value: string | null): SortOrder {
  return value === "asc" ? "asc" : "desc";
}

export function UsersView() {
  const { accessToken } = useAuth();
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();

  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const search = searchParams.get("search") ?? "";
  const sortBy = parseSortBy(searchParams.get("sortBy"));
  const sortOrder = parseSortOrder(searchParams.get("sortOrder"));

  const [listState, setListState] = useState<ListState>({ status: "loading" });
  const [isFetching, startFetchTransition] = useTransition();
  const [dialogUser, setDialogUser] = useState<AuthUser | null>(null);
  const [activityUser, setActivityUser] = useState<AuthUser | null>(null);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [verifyingUserId, setVerifyingUserId] = useState<string | null>(null);
  const [isMutating, setIsMutating] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  function updateParams(patch: Record<string, string | undefined>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (!value) {
        next.delete(key);
      } else {
        next.set(key, value);
      }
    }
    const queryString = next.toString();
    router.replace(queryString ? `${pathname}?${queryString}` : pathname, { scroll: false });
  }

  const { searchInput, setSearchInput } = useDebouncedSearchInput(search, (value) =>
    updateParams({ search: value || undefined, page: undefined })
  );

  useEffect(() => {
    if (!accessToken) return;

    let cancelled = false;
    startFetchTransition(async () => {
      try {
        const result = await listUsers({
          page,
          limit: PAGE_SIZE,
          search: search || undefined,
          sortBy,
          sortOrder,
        });
        if (!cancelled) setListState({ status: "success", ...result });
      } catch (error) {
        if (!cancelled) {
          setListState({
            status: "error",
            message: error instanceof Error ? error.message : "Unable to load users.",
          });
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [accessToken, page, search, sortBy, sortOrder, startFetchTransition]);

  async function refetchAfterMutation() {
    if (!accessToken) return;
    const result = await listUsers({
      page,
      limit: PAGE_SIZE,
      search: search || undefined,
      sortBy,
      sortOrder,
    });
    setListState({ status: "success", ...result });
  }

  async function performStatusChange(user: AuthUser, status: UserStatus) {
    if (!accessToken) return;
    setBusyUserId(user.id);
    try {
      await updateUserStatus(user.id, status);
      await refetchAfterMutation();
      setFeedback({
        message: status === "ACTIVE" ? "User activated." : "User deactivated.",
        severity: "success",
      });
    } catch (error) {
      setFeedback({
        message: error instanceof Error ? error.message : "Unable to update user status.",
        severity: "error",
      });
    } finally {
      setBusyUserId(null);
    }
  }

  function handleActivate(user: AuthUser) {
    void performStatusChange(user, "ACTIVE");
  }

  async function handleVerifyEmail(user: AuthUser) {
    if (!accessToken) return;
    setVerifyingUserId(user.id);
    try {
      await verifyUserEmail(user.id);
      await refetchAfterMutation();
      setFeedback({ message: "Email verified.", severity: "success" });
    } catch (error) {
      setFeedback({
        message: error instanceof Error ? error.message : "Unable to verify email.",
        severity: "error",
      });
    } finally {
      setVerifyingUserId(null);
    }
  }

  async function handleConfirmDeactivate() {
    if (!dialogUser) return;
    setIsMutating(true);
    await performStatusChange(dialogUser, "INACTIVE");
    setIsMutating(false);
    setDialogUser(null);
  }

  function handleSortChange(field: UsersSortBy) {
    if (field === sortBy) {
      updateParams({ sortOrder: sortOrder === "asc" ? "desc" : "asc" });
    } else {
      updateParams({ sortBy: field, sortOrder: "asc" });
    }
  }

  const counts = listState.status === "success" ? listState.meta.counts : null;

  return (
    <Stack spacing={3}>
      <Stack direction="row" sx={{ flexWrap: "wrap", gap: 2 }}>
        <StatCard label="Members" icon={PeopleAltOutlinedIcon} value={counts?.total ?? null} />
        <StatCard label="Active" icon={CheckCircleOutlinedIcon} value={counts?.active ?? null} />
        <StatCard label="Inactive" icon={HighlightOffOutlinedIcon} value={counts?.inactive ?? null} />
      </Stack>

      <Paper variant="outlined" sx={{ borderRadius: "16px", overflow: "hidden" }}>
        <Stack
          direction="row"
          sx={{ p: 3, justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 2 }}
        >
          <Typography variant="h6" sx={{ fontWeight: 700 }}>
            User Management
          </Typography>
          <TextField
            size="small"
            placeholder="Search by email, phone, or name"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            sx={{ width: { xs: "100%", sm: 260 }, "& .MuiOutlinedInput-root": { borderRadius: 999 } }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchOutlinedIcon fontSize="small" />
                  </InputAdornment>
                ),
              },
            }}
          />
        </Stack>

        {listState.status === "loading" && <PageLoader size="medium" />}

        {listState.status === "error" && (
          <Box sx={{ p: 3 }}>
            <Alert severity="error">{listState.message}</Alert>
          </Box>
        )}

        {listState.status === "success" && listState.users.length === 0 && (
          <Box sx={{ p: 6, textAlign: "center" }}>
            <Typography color="text.secondary">
              {search ? `No users match "${search}".` : "No users yet."}
            </Typography>
          </Box>
        )}

        {listState.status === "success" && listState.users.length > 0 && (
          <Box sx={{ opacity: isFetching ? 0.6 : 1, transition: "opacity 0.15s ease" }}>
            <UsersTable
              users={listState.users}
              startIndex={(listState.meta.page - 1) * listState.meta.limit}
              sortBy={sortBy}
              sortOrder={sortOrder}
              onSortChange={handleSortChange}
              busyUserId={busyUserId}
              onActivate={handleActivate}
              onRequestDeactivate={setDialogUser}
              verifyingUserId={verifyingUserId}
              onVerifyEmail={handleVerifyEmail}
              onViewActivity={setActivityUser}
            />
          </Box>
        )}

        {listState.status === "success" && listState.meta.totalPages > 1 && (
          <Stack sx={{ alignItems: "center", py: 3 }}>
            <Pagination
              count={listState.meta.totalPages}
              page={page}
              onChange={(_event, value) => updateParams({ page: String(value) })}
              color="primary"
              shape="rounded"
            />
          </Stack>
        )}
      </Paper>

      <DeactivateUserDialog
        user={dialogUser}
        isSubmitting={isMutating}
        onCancel={() => setDialogUser(null)}
        onConfirm={handleConfirmDeactivate}
      />

      <MemberActivityHistoryDialog user={activityUser} onClose={() => setActivityUser(null)} />

      <FeedbackSnackbar feedback={feedback} onClose={() => setFeedback(null)} />
    </Stack>
  );
}
