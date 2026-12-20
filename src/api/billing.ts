import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ENABLE_M4_BILLING_API } from "../config/features";
import { api, isNotFound } from "./client";

const DISABLED_MESSAGE = "M4 billing API is disabled";

function assertBillingEnabled(): void {
  if (!ENABLE_M4_BILLING_API) throw new Error(DISABLED_MESSAGE);
}

function safeNum(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

export type UtilityBillCategory = "Rent" | "Gas" | "Electricity" | "Maid" | "Wifi" | "Other";

export const UTILITY_BILL_CATEGORIES: { value: UtilityBillCategory; label: string }[] = [
  { value: "Rent", label: "Rent" },
  { value: "Gas", label: "Gas" },
  { value: "Electricity", label: "Electricity" },
  { value: "Maid", label: "Maid" },
  { value: "Wifi", label: "Wi-Fi" },
  { value: "Other", label: "Other" },
];

// source: MessMate.BLL/DTOs/Billing/UtilityBillDto.cs
export interface UtilityBillDto {
  id: number;
  messId: number;
  /** "YYYY-MM" */
  month: string;
  category: UtilityBillCategory | string;
  amount: number;
  note: string;
  addedByUserId: number;
  createdAt: string;
}

// source: MessMate.BLL/DTOs/Billing/CreateUtilityBillDto.cs
export interface CreateUtilityBillRequest {
  month: string;
  category: UtilityBillCategory;
  amount: number;
  note?: string;
}

// source: MessMate.BLL/DTOs/Billing/UpdateUtilityBillDto.cs
export interface UpdateUtilityBillRequest {
  category: UtilityBillCategory;
  amount: number;
  note?: string;
}

// source: MessMate.BLL/DTOs/Billing/MonthlyStatementDto.cs
export interface MonthlyStatementDto {
  id: number;
  messId: number;
  userId: number;
  memberName: string;
  /** "YYYY-MM" */
  month: string;
  totalMeals: number;
  mealRate: number;
  mealCost: number;
  utilityShare: number;
  totalDeposit: number;
  finalBalance: number;
  balanceStatus: "Refundable" | "Payable" | "Settled" | string;
  generatedAt: string;
}

function normalizeBill(bill: UtilityBillDto): UtilityBillDto {
  return {
    ...bill,
    amount: safeNum(bill.amount),
    note: bill.note ?? "",
  };
}

function normalizeStatement(statement: MonthlyStatementDto): MonthlyStatementDto {
  return {
    ...statement,
    memberName: statement.memberName ?? "",
    totalMeals: safeNum(statement.totalMeals),
    mealRate: safeNum(statement.mealRate),
    mealCost: safeNum(statement.mealCost),
    utilityShare: safeNum(statement.utilityShare),
    totalDeposit: safeNum(statement.totalDeposit),
    finalBalance: safeNum(statement.finalBalance),
    balanceStatus: statement.balanceStatus ?? "",
  };
}

// --- 1. POST /api/utilitybills (Manager, returns 201 UtilityBillDto) -----------
export function useCreateUtilityBill() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateUtilityBillRequest) => {
      assertBillingEnabled();
      const { data } = await api.post<UtilityBillDto>("/api/utilitybills", body);
      return normalizeBill(data);
    },
    onSuccess: (_bill, body) => {
      void queryClient.invalidateQueries({ queryKey: ["utilitybills", body.month] });
    },
  });
}

// --- 2. GET /api/utilitybills?month=YYYY-MM (Member, returns UtilityBillDto[]) -
export function useUtilityBills(month: string) {
  return useQuery({
    queryKey: ["utilitybills", month],
    queryFn: async () => {
      assertBillingEnabled();
      const { data } = await api.get<UtilityBillDto[]>("/api/utilitybills", { params: { month } });
      return Array.isArray(data) ? data.map(normalizeBill) : [];
    },
    enabled: ENABLE_M4_BILLING_API,
    refetchInterval: 20_000,
  });
}

// --- 3. PUT /api/utilitybills/{id} (Manager, returns 200 UtilityBillDto) -------
export function useUpdateUtilityBill() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: number; month: string; body: UpdateUtilityBillRequest }) => {
      assertBillingEnabled();
      const { data } = await api.put<UtilityBillDto>(`/api/utilitybills/${id}`, body);
      return normalizeBill(data);
    },
    onSuccess: (_bill, variables) => {
      void queryClient.invalidateQueries({ queryKey: ["utilitybills", variables.month] });
    },
  });
}

// --- 4. DELETE /api/utilitybills/{id} (Manager, returns 204 NoContent) ---------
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

// --- 5. POST /api/statements/generate?month=YYYY-MM (Manager, 200 list) --------
export function useGenerateStatement() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (month: string) => {
      assertBillingEnabled();
      const { data } = await api.post<MonthlyStatementDto[]>("/api/statements/generate", null, {
        params: { month },
      });
      return Array.isArray(data) ? data.map(normalizeStatement) : [];
    },
    onSuccess: (statements, month) => {
      queryClient.setQueryData<MonthlyStatementDto[]>(["statements", month], statements);
      void queryClient.invalidateQueries({ queryKey: ["statements", month] });
      void queryClient.invalidateQueries({ queryKey: ["statements", "my", month] });
    },
  });
}

// --- 6. GET /api/statements?month=YYYY-MM (Member, 200 MonthlyStatementDto[]) --
export function useStatements(month: string) {
  return useQuery({
    queryKey: ["statements", month],
    queryFn: async () => {
      assertBillingEnabled();
      const { data } = await api.get<MonthlyStatementDto[]>("/api/statements", { params: { month } });
      return Array.isArray(data) ? data.map(normalizeStatement) : [];
    },
    enabled: ENABLE_M4_BILLING_API,
    refetchInterval: 20_000,
  });
}

// --- 7. GET /api/statements/my?month=YYYY-MM (Member, 200 DTO or 404 -> null) --
export function useMyStatement(month: string, enabled = true) {
  return useQuery({
    queryKey: ["statements", "my", month],
    queryFn: async (): Promise<MonthlyStatementDto | null> => {
      assertBillingEnabled();
      try {
        const { data } = await api.get<MonthlyStatementDto>("/api/statements/my", { params: { month } });
        return data ? normalizeStatement(data) : null;
      } catch (error) {
        if (isNotFound(error)) return null;
        throw error;
      }
    },
    enabled: ENABLE_M4_BILLING_API && enabled,
    refetchInterval: 20_000,
  });
}
