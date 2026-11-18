import { apiFetch, apiFetchEnvelope } from "@/lib/http/api-client";
import type { AuthUser, UserStatus } from "@/types/auth";

export type UsersSortBy = "createdAt" | "email" | "phone";
export type SortOrder = "asc" | "desc";

export interface ListUsersParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: UserStatus;
  sortBy?: UsersSortBy;
  sortOrder?: SortOrder;
}

export interface UsersStatusCounts {
  total: number;
  active: number;
  inactive: number;
}

export interface UsersListMeta {
  requestId: string;
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  /** Counts across all users matching the current search/status filter, not just the current page. */
  counts: UsersStatusCounts;
}

export interface ListUsersResult {
  users: AuthUser[];
  meta: UsersListMeta;
}

export async function listUsers(params: ListUsersParams = {}): Promise<ListUsersResult> {
  const query = new URLSearchParams();
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  if (params.search) query.set("search", params.search);
  if (params.status) query.set("status", params.status);
  if (params.sortBy) query.set("sortBy", params.sortBy);
  if (params.sortOrder) query.set("sortOrder", params.sortOrder);

  const queryString = query.toString();
  const envelope = await apiFetchEnvelope<AuthUser[], UsersListMeta>(
    `/admin/users${queryString ? `?${queryString}` : ""}`
  );

  return { users: envelope.data, meta: envelope.meta };
}

export function updateUserStatus(userId: string, status: UserStatus): Promise<AuthUser> {
  return apiFetch<AuthUser>(`/admin/users/${userId}/status`, {
    method: "PATCH",
    body: { status },
  });
}

/**
 * Manual override for support cases (e.g. a verification email that never
 * arrived). Safe to call even if the user is already verified — a no-op
 * server-side. Returns the same profile shape as updateUserStatus.
 */
export function verifyUserEmail(userId: string): Promise<AuthUser> {
  return apiFetch<AuthUser>(`/admin/users/${userId}/verify-email`, {
    method: "PATCH",
  });
}
