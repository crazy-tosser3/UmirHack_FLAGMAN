import type { UserRole, UserStatus } from "@lib/types";

export type MemberRole = Exclude<UserRole, "supplier">;

export interface Member {
  userId: string;
  accountId: string;
  name: string;
  email: string;
  role: MemberRole;
  status: UserStatus;
  membershipStatus: "active" | "disabled";
  createdAt: string;
}

export interface MemberInvite {
  inviteUrl: string;
  expiresAt: string;
  clicks: number;
}
