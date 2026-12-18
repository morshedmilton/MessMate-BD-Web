import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ENABLE_M4_BILLING_API } from "../config/features";
import { api } from "./client";

// ===========================================================================
// M4 BILLING HOOKS — PENDING. Member 4's billing API is not merged yet.
//
// None of these routes exist in openapi.local.json / schema.d.ts today, so
// the types below are ASSUMED from the project overview
// (`docs/full project overview for (ai agents).md` lines 149-199: model
// fields and the M4 route table) and from DESIGN-CONTRACT.md §12.
//
// Safety rails while ENABLE_M4_BILLING_API is false:
//   - every query passes `enabled: ENABLE_M4_BILLING_API`, so it never fetches;
//   - every mutation calls assertBillingEnabled() and throws
//     "M4 billing API is disabled" BEFORE axios is touched.
//
// Reconcile this file with the real controllers and DTOs after M4 merges:
// see M4_HOOKUP_GUIDE.md at the repo root.
// ===========================================================================

const DISABLED_MESSAGE = "M4 billing API is disabled";

function assertBillingEnabled(): void {
  if (!ENABLE_M4_BILLING_API) throw new Error(DISABLED_MESSAGE);
}

export type UtilityBillCategory = "Rent" | "Gas" | "Electricity" | "Maid" | "Wifi" | "Other";

/** ASSUMED from overview line 154 (`FixedUtilityBill`): id, messId, month, category, amount, note, addedByUserId, createdAt. */
export interface UtilityBillDto {
  id: number;
  messId: number;
  /** "YYYY-MM" */
  month: string;
  category: UtilityBillCategory;
  amount: number;
  note: string;
  addedByUserId: number;
  createdAt: string;
}

/** ASSUMED (contract §12): body for POST /api/utilitybills. */
export interface CreateUtilityBillRequest {
  month: string;
  category: UtilityBillCategory;
  amount: number;
  note?: string;
}

/** ASSUMED (contract §12): body for PUT /api/utilitybills/{id}. */
export interface UpdateUtilityBillRequest {
  category: UtilityBillCategory;
  amount: number;
  note?: string;
}

/** ASSUMED from overview line 155 (`MonthlyStatement`). */
export interface MonthlyStatementDto {
  id: number;
  messId: number;
  userId: number;
  /** "YYYY-MM" */
  month: string;
  totalMeals: number;
  mealRate: number;
  mealCost: number;
  utilityShare: number;
  totalDeposit: number;
  finalBalance: number;
  generatedAt: string;
}

// --- 1. POST /api/utilitybills (Manager) ------------------------------------
export function useCreateUtilityBill() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateUtilityBillRequest) => {
      assertBillingEnabled();
      return (await api.post<UtilityBillDto>("/api/utilitybills", body)).data;
    },
    onSuccess: (_bill, body) => {
      void queryClient.invalidateQueries({ queryKey: ["utilitybills", body.month] });
    },
  });
}

// --- 2. GET /api/utilitybills?month=YYYY-MM (Member) ------------------------
export function useUtilityBills(month: string) {
  return useQuery({
    queryKey: ["utilitybills", month],
    queryFn: async () => {
      assertBillingEnabled();
      return (await api.get<UtilityBillDto[]>("/api/utilitybills", { params: { month } })).data;
    },
    enabled: ENABLE_M4_BILLING_API,
  });
}

// --- 3. PUT /api/utilitybills/{id} (Manager) --------------------------------
export function useUpdateUtilityBill() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: number; month: string; body: UpdateUtilityBillRequest }) => {
      assertBillingEnabled();
      return (await api.put<UtilityBillDto>(`/api/utilitybills/${id}`, body)).data;
    },
    onSuccess: (_bill, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["utilitybills", variables.month] });
    },
  });
}

// --- 4. DELETE /api/utilitybills/{id} (Manager) -----------------------------
export function useDeleteUtilityBill() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id }: { id: number; month: string }) => {
      assertBillingEnabled();
      await api.delete(`/api/utilitybills/${id}`);
    },
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["utilitybills", variables.month] });
    },
  });
}

// --- 5. POST /api/statements/generate?month=YYYY-MM (Manager) ---------------
export function useGenerateStatement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (month: string) => {
      assertBillingEnabled();
      return (await api.post<MonthlyStatementDto[]>("/api/statements/generate", null, { params: { month } }))
        .data;
    },
    onSuccess: (_statements, month) => {
      void queryClient.invalidateQueries({ queryKey: ["statements", month] });
      void queryClient.invalidateQueries({ queryKey: ["statements", "my", month] });
    },
  });
}

// --- 6. GET /api/statements?month=YYYY-MM (Member) --------------------------
export function useStatements(month: string) {
  return useQuery({
    queryKey: ["statements", month],
    queryFn: async () => {
      assertBillingEnabled();
      return (await api.get<MonthlyStatementDto[]>("/api/statements", { params: { month } })).data;
    },
    enabled: ENABLE_M4_BILLING_API,
  });
}

// --- 7. GET /api/statements/my?month=YYYY-MM (Member) -----------------------
export function useMyStatement(month: string) {
  return useQuery({
    queryKey: ["statements", "my", month],
    queryFn: async () => {
      assertBillingEnabled();
      return (await api.get<MonthlyStatementDto>("/api/statements/my", { params: { month } })).data;
    },
    enabled: ENABLE_M4_BILLING_API,
  });
}
