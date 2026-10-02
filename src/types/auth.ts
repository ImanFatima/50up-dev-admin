export type UserRole = "ADMIN" | "USER";

export type UserStatus = "ACTIVE" | "INACTIVE";

export interface AuthUser {
  id: string;
  email: string;
  phone: string;
  /** Full display name (firstName + " " + lastName). Null until the user completes onboarding. */
  userName: string | null;
  firstName: string | null;
  lastName: string | null;
  role: UserRole;
  status: UserStatus;
  isEmailVerified: boolean;
  createdAt: string;
}

export interface SignInResponse {
  accessToken: string;
  expiresIn: number;
  user: AuthUser;
}
