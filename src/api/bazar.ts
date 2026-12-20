import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import type { Bazar, CreateBazarRequest, CreateDepositRequest, Deposit } from "./types";

// M3 bazar + deposit calls (DESIGN-CONTRACT.md §4, §6.5, §6.6).
// Query keys: ["bazar", month], ["deposits", month].

function monthOf(date: string | null | undefined): string {
  return (date ?? "").slice(0, 7);
}

/** Swap one row in the cached list so its status stamp moves before the refetch lands. */
function replaceRow<T extends { id: number }>(rows: T[] | undefined, updated: T): T[] | undefined {
  return rows?.map((row) => (row.id === updated.id ? updated : row));
}

export function useBazar(month: string) {
  return useQuery({
    queryKey: ["bazar", month],
    queryFn: async () => (await api.get<Bazar[]>("/api/bazar", { params: { month } })).data,
    refetchInterval: 20_000,
  });
}

export function useCreateBazar() {
  const queryClient = useQueryClient();
  return useMutation({
    // The server stores every new entry as Pending (BazarService.cs CreateBazarAsync).
    mutationFn: async (body: CreateBazarRequest) => (await api.post<Bazar>("/api/bazar", body)).data,
    onSuccess: (bazar, body) => {
      const month = monthOf(bazar?.expenseDate ?? body.expenseDate);
      void queryClient.invalidateQueries(month ? { queryKey: ["bazar", month] } : { queryKey: ["bazar"] });
    },
  });
}

export function useApproveBazar() {
  const queryClient = useQueryClient();
  return useMutation({
    // A PersonalPocket approval also inserts an Approved deposit for the buyer (BazarService.cs ApproveBazarAsync).
    mutationFn: async (id: number) => (await api.put<Bazar>(`/api/bazar/${id}/approve`)).data,
    onSuccess: (bazar) => {
      const month = monthOf(bazar?.expenseDate);
      if (bazar && month) {
        queryClient.setQueryData<Bazar[]>(["bazar", month], (rows) => replaceRow(rows, bazar));
      }
      void queryClient.invalidateQueries(month ? { queryKey: ["bazar", month] } : { queryKey: ["bazar"] });
      if (!bazar || bazar.paidFrom === "PersonalPocket") {
        // The buyer's deposit ledger gained an auto-credit; refresh it so /deposits shows it.
        void queryClient.invalidateQueries(month ? { queryKey: ["deposits", month] } : { queryKey: ["deposits"] });
      }
    },
  });
}

export function useRejectBazar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => (await api.put<Bazar>(`/api/bazar/${id}/reject`)).data,
    onSuccess: (bazar) => {
      const month = monthOf(bazar?.expenseDate);
      if (bazar && month) {
        queryClient.setQueryData<Bazar[]>(["bazar", month], (rows) => replaceRow(rows, bazar));
      }
      void queryClient.invalidateQueries(month ? { queryKey: ["bazar", month] } : { queryKey: ["bazar"] });
    },
  });
}

export function useDeposits(month: string) {
  return useQuery({
    queryKey: ["deposits", month],
    queryFn: async () => (await api.get<Deposit[]>("/api/deposits", { params: { month } })).data,
    refetchInterval: 20_000,
  });
}

export function useCreateDeposit() {
  const queryClient = useQueryClient();
  return useMutation({
    // The server stores every manual deposit as Pending (DepositService.cs CreateDepositAsync).
    mutationFn: async (body: CreateDepositRequest) => (await api.post<Deposit>("/api/deposits", body)).data,
    onSuccess: (deposit, body) => {
      const month = monthOf(deposit?.depositDate ?? body.depositDate);
      void queryClient.invalidateQueries(month ? { queryKey: ["deposits", month] } : { queryKey: ["deposits"] });
    },
  });
}

export function useApproveDeposit() {
  const queryClient = useQueryClient();
  return useMutation({
    // There is no reject endpoint for deposits; auto-credits arrive already Approved.
    mutationFn: async (id: number) => (await api.put<Deposit>(`/api/deposits/${id}/approve`)).data,
    onSuccess: (deposit) => {
      const month = monthOf(deposit?.depositDate);
      if (deposit && month) {
        queryClient.setQueryData<Deposit[]>(["deposits", month], (rows) => replaceRow(rows, deposit));
      }
      void queryClient.invalidateQueries(month ? { queryKey: ["deposits", month] } : { queryKey: ["deposits"] });
    },
  });
}
