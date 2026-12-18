import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import type { Bazar, CreateBazarRequest, CreateDepositRequest, Deposit } from "./types";

// M3 bazar + deposit calls. Query keys: ["bazar", month], ["deposits", month] (contract §4).

export function useBazar(month: string) {
  return useQuery({
    queryKey: ["bazar", month],
    queryFn: async () => (await api.get<Bazar[]>("/api/bazar", { params: { month } })).data,
  });
}

export function useCreateBazar() {
  const queryClient = useQueryClient();
  return useMutation({
    // Server sets status Pending (BazarService.cs:34).
    mutationFn: async (body: CreateBazarRequest) => (await api.post<Bazar>("/api/bazar", body)).data,
    onSuccess: (bazar, body) => {
      const month = (bazar?.expenseDate ?? body.expenseDate ?? "").slice(0, 7);
      void queryClient.invalidateQueries(month ? { queryKey: ["bazar", month] } : { queryKey: ["bazar"] });
    },
  });
}

export function useApproveBazar() {
  const queryClient = useQueryClient();
  return useMutation({
    // Approving a PersonalPocket entry also inserts an Approved deposit (BazarService.cs:77-98).
    mutationFn: async (id: number) => (await api.put<Bazar>(`/api/bazar/${id}/approve`)).data,
    onSuccess: (bazar) => {
      const month = bazar?.expenseDate?.slice(0, 7);
      if (month) {
        void queryClient.invalidateQueries({ queryKey: ["bazar", month] });
        if (bazar.paidFrom === "PersonalPocket") {
          void queryClient.invalidateQueries({ queryKey: ["deposits", month] });
        }
      } else {
        void queryClient.invalidateQueries({ queryKey: ["bazar"] });
        void queryClient.invalidateQueries({ queryKey: ["deposits"] });
      }
    },
  });
}

export function useRejectBazar() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => (await api.put<Bazar>(`/api/bazar/${id}/reject`)).data,
    onSuccess: (bazar) => {
      const month = bazar?.expenseDate?.slice(0, 7);
      void queryClient.invalidateQueries(month ? { queryKey: ["bazar", month] } : { queryKey: ["bazar"] });
    },
  });
}

export function useDeposits(month: string) {
  return useQuery({
    queryKey: ["deposits", month],
    queryFn: async () => (await api.get<Deposit[]>("/api/deposits", { params: { month } })).data,
  });
}

export function useCreateDeposit() {
  const queryClient = useQueryClient();
  return useMutation({
    // Server sets status Pending; sourceType Manual.
    mutationFn: async (body: CreateDepositRequest) =>
      (await api.post<Deposit>("/api/deposits", body)).data,
    onSuccess: (deposit, body) => {
      const month = (deposit?.depositDate ?? body.depositDate ?? "").slice(0, 7);
      void queryClient.invalidateQueries(month ? { queryKey: ["deposits", month] } : { queryKey: ["deposits"] });
    },
  });
}

export function useApproveDeposit() {
  const queryClient = useQueryClient();
  return useMutation({
    // There is no reject endpoint for deposits; auto deposits arrive already Approved.
    mutationFn: async (id: number) => (await api.put<Deposit>(`/api/deposits/${id}/approve`)).data,
    onSuccess: (deposit) => {
      const month = deposit?.depositDate?.slice(0, 7);
      void queryClient.invalidateQueries(month ? { queryKey: ["deposits", month] } : { queryKey: ["deposits"] });
    },
  });
}
