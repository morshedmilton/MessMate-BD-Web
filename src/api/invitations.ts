import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../auth/AuthContext";
import { api } from "./client";
import type {
  Invitation,
  InviteAcceptResponse,
  InviteByUsernameRequest,
  InviteByUsernameResponse,
  InviteLinkResponse,
  InvitePreview,
  MessageResponse,
  UserSearch,
} from "./types";

// M1 invitation calls. Query keys: ["invitations","notifications"], ["invitations","preview",token].

export function useSearchUsers(username: string) {
  const trimmed = username.trim();
  return useQuery({
    queryKey: ["invitations", "search", trimmed],
    queryFn: async () =>
      (await api.get<UserSearch[]>("/api/invitations/search-user", { params: { username: trimmed } }))
        .data,
    enabled: trimmed.length >= 2,
  });
}

export function useInviteByUsername() {
  return useMutation({
    mutationFn: async (body: InviteByUsernameRequest) =>
      (await api.post<InviteByUsernameResponse>("/api/invitations/by-username", body)).data,
  });
}

export function useCreateInviteLink() {
  return useMutation({
    mutationFn: async () => (await api.post<InviteLinkResponse>("/api/invitations/link")).data,
  });
}

export function useMyInvitations() {
  return useQuery({
    queryKey: ["invitations", "notifications"],
    queryFn: async () => (await api.get<Invitation[]>("/api/invitations/my-notifications")).data,
    // Shell chrome (the top-bar inbox count): a failed fetch stays quiet and is not multiplied.
    retry: false,
    refetchInterval: 15_000,
  });
}

export function useInvitePreview(token: string | undefined) {
  return useQuery({
    queryKey: ["invitations", "preview", token ?? ""],
    queryFn: async () =>
      (await api.get<InvitePreview>(`/api/invitations/preview/${encodeURIComponent(token ?? "")}`))
        .data,
    enabled: !!token,
    retry: false, // a 404/400 here is an answer about the link, not a glitch
  });
}

export function useAcceptInvitation() {
  const queryClient = useQueryClient();
  const { applySession } = useAuth();
  return useMutation({
    mutationFn: async (id: number) =>
      (await api.post<InviteAcceptResponse>(`/api/invitations/${id}/accept`)).data,
    onSuccess: (result) => {
      if (result.token) {
        applySession({
          token: result.token,
          expiresAt: result.expiresAt,
          messId: result.invitation.messId,
          messName: result.invitation.messName,
        });
      }
      void queryClient.invalidateQueries({ queryKey: ["mess"] });
      void queryClient.invalidateQueries({ queryKey: ["invitations", "notifications"] });
      void queryClient.invalidateQueries({ queryKey: ["meals"] });
      void queryClient.invalidateQueries({ queryKey: ["mealoff"] });
      void queryClient.invalidateQueries({ queryKey: ["bazar"] });
      void queryClient.invalidateQueries({ queryKey: ["deposits"] });
      void queryClient.invalidateQueries({ queryKey: ["utilitybills"] });
      void queryClient.invalidateQueries({ queryKey: ["statements"] });
    },
  });
}

export function useRejectInvitation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) =>
      (await api.post<MessageResponse>(`/api/invitations/${id}/reject`)).data,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["invitations", "notifications"] });
    },
  });
}

export function useAcceptInvitationByToken() {
  const queryClient = useQueryClient();
  const { applySession } = useAuth();
  return useMutation({
    mutationFn: async (token: string) =>
      (
        await api.post<InviteAcceptResponse>(
          `/api/invitations/accept-by-token/${encodeURIComponent(token)}`,
        )
      ).data,
    onSuccess: (result) => {
      if (result.token) {
        applySession({
          token: result.token,
          expiresAt: result.expiresAt,
          messId: result.invitation.messId,
          messName: result.invitation.messName,
        });
      }
      void queryClient.invalidateQueries({ queryKey: ["mess"] });
      void queryClient.invalidateQueries({ queryKey: ["invitations", "notifications"] });
      void queryClient.invalidateQueries({ queryKey: ["meals"] });
      void queryClient.invalidateQueries({ queryKey: ["mealoff"] });
      void queryClient.invalidateQueries({ queryKey: ["bazar"] });
      void queryClient.invalidateQueries({ queryKey: ["deposits"] });
      void queryClient.invalidateQueries({ queryKey: ["utilitybills"] });
      void queryClient.invalidateQueries({ queryKey: ["statements"] });
    },
  });
}
