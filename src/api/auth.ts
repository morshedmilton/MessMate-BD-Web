import { useMutation } from "@tanstack/react-query";
import { api } from "./client";
import type {
  AuthResponse,
  ForgotPasswordRequest,
  LoginRequest,
  MessageResponse,
  RegisterRequest,
  ResendOtpRequest,
  ResetPasswordRequest,
  VerifyOtpRequest,
} from "./types";

// M1 auth calls. Mutations only: each posts on explicit submit and returns the parsed response.
// After useLogin succeeds, call `loginUser(auth)` from AuthContext to store the token + summary.

export function useLogin() {
  return useMutation({
    mutationFn: async (body: LoginRequest) =>
      (await api.post<AuthResponse>("/api/auth/login", body)).data,
  });
}

export function useRegister() {
  return useMutation({
    mutationFn: async (body: RegisterRequest) =>
      (await api.post<MessageResponse>("/api/auth/register", body)).data,
  });
}

export function useVerifyOtp() {
  return useMutation({
    mutationFn: async (body: VerifyOtpRequest) =>
      (await api.post<MessageResponse>("/api/auth/verify-otp", body)).data,
  });
}

export function useResendOtp() {
  return useMutation({
    mutationFn: async (body: ResendOtpRequest) =>
      (await api.post<MessageResponse>("/api/auth/resend-otp", body)).data,
  });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: async (body: ForgotPasswordRequest) =>
      (await api.post<MessageResponse>("/api/auth/forgot-password", body)).data,
  });
}

export function useResetPassword() {
  return useMutation({
    mutationFn: async (body: ResetPasswordRequest) =>
      (await api.post<MessageResponse>("/api/auth/reset-password", body)).data,
  });
}
