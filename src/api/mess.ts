import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../auth/AuthContext";
import { api } from "./client";
import type { CreateMessRequest, MessageResponse, Mess, MessResult, UpdateMessRequest } from "./types";

// M1 mess calls. Query key: ["mess"] (contract §4).

export function useMess() {
  return useQuery({
    queryKey: ["mess"],
    queryFn: async () => (await api.get<Mess>("/api/mess/my")).data,
  });
}

export function useCreateMess() {
  const queryClient = useQueryClient();
  const { applySession } = useAuth();
  return useMutation({
    mutationFn: async (body: CreateMessRequest) =>
      (await api.post<MessResult>("/api/mess", body)).data,
    onSuccess: (result) => {
      // Creating a mess changes the MessId claim, so the response carries a new JWT.
      if (result.token) {
        applySession({
          token: result.token,
          expiresAt: result.expiresAt,
          messId: result.mess?.id ?? null,
          messName: result.mess?.name ?? null,
        });
      }
      void queryClient.invalidateQueries({ queryKey: ["mess"] });
    },
  });
}

export function useUpdateMess() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: number; body: UpdateMessRequest }) =>
      (await api.put<Mess>(`/api/mess/${id}`, body)).data,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["mess"] });
    },
  });
}

export function useRemoveMember() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ messId, userId }: { messId: number; userId: number }) =>
      (await api.delete<MessageResponse>(`/api/mess/${messId}/members/${userId}`)).data,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["mess"] });
    },
  });
}
