import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth, writeCachedMess } from "../auth/AuthContext";
import { api, isNotFound } from "./client";
import type { CreateMessRequest, MessageResponse, Mess, MessResult, UpdateMessRequest } from "./types";

// M1 mess calls. Query key: ["mess"] (contract §4).

function resolveManagerName(mess: Mess): string {
  const manager = Array.isArray(mess.members)
    ? mess.members.find((member) => member.role === "MessManager" || member.userId === mess.managerId)
    : undefined;
  return manager?.fullName?.trim() || mess.managerName?.trim() || "your mess manager";
}

/**
 * `enabled: false` skips the request when the user has no mess yet (the endpoint answers 404
 * for them and the hub shows its "no mess" state instead).
 */
export function useMess(enabled = true) {
  const { user, clearMessMembership } = useAuth();
  const query = useQuery({
    queryKey: ["mess"],
    queryFn: async () => (await api.get<Mess>("/api/mess/my")).data,
    enabled,
    refetchInterval: 15_000,
  });

  useEffect(() => {
    if (query.data && user) {
      writeCachedMess(user.userId, {
        messName: query.data.name,
        managerName: resolveManagerName(query.data),
      });
    }
  }, [query.data, user]);

  useEffect(() => {
    if (query.isError && isNotFound(query.error)) {
      clearMessMembership();
    }
  }, [query.isError, query.error, clearMessMembership]);

  return query;
}

export function useCreateMess() {
  const queryClient = useQueryClient();
  const { user, applySession } = useAuth();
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
      if (result.mess && user) {
        writeCachedMess(user.userId, {
          messName: result.mess.name,
          managerName: resolveManagerName(result.mess),
        });
      }
      void queryClient.invalidateQueries({ queryKey: ["mess"] });
      void queryClient.invalidateQueries({ queryKey: ["invitations", "notifications"] });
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
      void queryClient.invalidateQueries({ queryKey: ["meals"] });
      void queryClient.invalidateQueries({ queryKey: ["mealoff"] });
      void queryClient.invalidateQueries({ queryKey: ["statements"] });
    },
  });
}
