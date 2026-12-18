import type { components } from "./schema";

// Request bodies come straight from the generated OpenAPI types.
export type Schemas = components["schemas"];

export type LoginRequest = Schemas["LoginDto"];
export type RegisterRequest = Omit<Schemas["RegisterDto"], "role"> & { role?: "Boarder" | "MessManager" };
export type VerifyOtpRequest = Schemas["VerifyOtpDto"];
export type ResendOtpRequest = Schemas["ResendOtpDto"];
export type ForgotPasswordRequest = Schemas["ForgotPasswordDto"];
export type ResetPasswordRequest = Schemas["ResetPasswordDto"];
export type CreateMessRequest = Schemas["CreateMessDto"];
export type UpdateMessRequest = Schemas["UpdateMessDto"];
export type InviteByUsernameRequest = Schemas["InviteByUsernameDto"];
export type CreateMealRequest = Schemas["CreateMealDto"];
export type UpdateMealRequest = Schemas["UpdateMealDto"];
export type CreateMealOffRequest = Schemas["CreateMealOffDto"];
export type ReviewMealOffRequest = Omit<Schemas["ReviewMealOffDto"], "status"> & {
  status: "Approved" | "Rejected";
};
export type CreateBazarRequest = Omit<Schemas["CreateBazarDto"], "paidFrom"> & {
  paidFrom: "MessFund" | "PersonalPocket";
};
export type CreateDepositRequest = Schemas["CreateDepositDto"];

// ---------------------------------------------------------------------------
// Response DTOs. The OpenAPI snapshot types request bodies only (every response
// is `content?: never`), so these are hand-written from the backend C# sources.
// Paths are relative to the backend repo root `MessMate/`.
// ---------------------------------------------------------------------------

/** `{ message: string }` error/success envelope used by every controller. */
export interface MessageResponse {
  message: string;
}

/** `MessMate.BLL/DTOs/Auth/AuthResponseDto.cs` */
export interface AuthResponse {
  token: string;
  userId: number;
  fullName: string;
  username: string;
  email: string;
  role: string;
  /** Null when the user has not created or joined a mess yet. */
  messId: number | null;
  messName: string | null;
  expiresAt: string;
}

/** `MessMate.BLL/DTOs/Mess/MessMemberDto.cs` */
export interface MessMember {
  userId: number;
  fullName: string;
  username: string;
  email: string;
  role: string;
  joinedAt: string;
}

/** `MessMate.BLL/DTOs/Mess/MessDto.cs` */
export interface Mess {
  id: number;
  name: string;
  address: string;
  currency: string;
  managerId: number;
  managerName: string;
  memberCount: number;
  createdAt: string;
  members: MessMember[];
}

/** `MessMate.BLL/DTOs/Mess/MessResult.cs` — `POST /api/mess` (token replaces the old JWT). */
export interface MessResult {
  success: boolean;
  message: string;
  mess: Mess | null;
  token: string;
  expiresAt: string;
}

/** `MessMate.BLL/DTOs/Mess/UserSearchDto.cs` */
export interface UserSearch {
  userId: number;
  username: string;
  fullName: string;
}

/** `MessMate.BLL/DTOs/Mess/InvitationDto.cs` */
export interface Invitation {
  id: number;
  messId: number;
  messName: string;
  invitedByUsername: string;
  inviteType: string;
  status: string;
  expiresAt: string | null;
  createdAt: string;
}

/** `MessMate.BLL/DTOs/Mess/InviteLinkResponseDto.cs` */
export interface InviteLinkResponse {
  inviteToken: string;
  inviteLink: string;
  expiresAt: string;
}

/** `MessMate.BLL/DTOs/Mess/InvitePreviewDto.cs` */
export interface InvitePreview {
  messName: string;
  messAddress: string;
  managerName: string;
  isValid: boolean;
  message: string;
}

/** `POST /api/invitations/by-username` — `InvitationController.cs:56`. */
export interface InviteByUsernameResponse {
  message: string;
  invitation: Invitation;
}

/** `POST /api/invitations/{id}/accept` and `accept-by-token/{token}` — `InvitationController.cs:123,157`. */
export interface InviteAcceptResponse {
  message: string;
  invitation: Invitation;
  token: string;
  expiresAt: string;
}

/** `MessMate.BLL/DTOs/Meal/MealDto.cs` */
export interface Meal {
  id: number;
  userId: number;
  userName: string;
  mealDate: string;
  breakfast: number;
  lunch: number;
  dinner: number;
  totalMeals: number;
  createdAt: string;
}

/** `MessMate.BLL/DTOs/Meal/MealOffDto.cs` */
export interface MealOff {
  id: number;
  userId: number;
  userName: string;
  fromDate: string;
  toDate: string;
  reason: string;
  status: string;
  reviewedByUserId: number | null;
  reviewedAt: string | null;
}

/** `MessMate.BLL/DTOs/Bazar/BazarDto.cs` */
export interface Bazar {
  id: number;
  buyerUserId: number;
  buyerName: string;
  expenseDate: string;
  itemsDescription: string;
  amount: number;
  paidFrom: "MessFund" | "PersonalPocket" | string;
  status: "Pending" | "Approved" | "Rejected" | string;
  approvedByUserId: number | null;
  createdAt: string;
}

/** `MessMate.BLL/DTOs/Bazar/DepositDto.cs` */
export interface Deposit {
  id: number;
  userId: number;
  userName: string;
  amount: number;
  depositDate: string;
  note: string;
  sourceType: "Manual" | "AutoFromPersonalBazar" | string;
  relatedBazarExpenseId: number | null;
  status: "Pending" | "Approved" | "Rejected" | string;
  approvedByUserId: number | null;
  createdAt: string;
}
