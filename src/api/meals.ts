import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "./client";
import type {
  CreateMealOffRequest,
  CreateMealRequest,
  Meal,
  MealOff,
  MessageResponse,
  ReviewMealOffRequest,
  UpdateMealRequest,
} from "./types";

// M2 daily meals + meal-off calls. Query keys: ["meals", month], ["mealoff"] (contract §4).

function monthOfDate(dateOnly: string): string {
  return dateOnly.slice(0, 7);
}

export function useMeals(month: string) {
  return useQuery({
    queryKey: ["meals", month],
    queryFn: async () => (await api.get<Meal[]>("/api/meals", { params: { month } })).data,
    refetchInterval: 20_000,
  });
}

export function useCreateMeal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateMealRequest) => (await api.post<Meal>("/api/meals", body)).data,
    onSuccess: (meal, body) => {
      void queryClient.invalidateQueries({
        queryKey: ["meals", monthOfDate(meal?.mealDate ?? body.mealDate)],
      });
    },
  });
}

export function useUpdateMeal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: number; body: UpdateMealRequest }) =>
      (await api.put<Meal>(`/api/meals/${id}`, body)).data,
    onSuccess: (meal) => {
      const month = meal?.mealDate ? monthOfDate(meal.mealDate) : undefined;
      void queryClient.invalidateQueries(month ? { queryKey: ["meals", month] } : { queryKey: ["meals"] });
    },
  });
}

export function useDeleteMeal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => (await api.delete<MessageResponse>(`/api/meals/${id}`)).data,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["meals"] });
    },
  });
}

export function useMealOffRequests(enabled = true) {
  return useQuery({
    queryKey: ["mealoff"],
    queryFn: async () => (await api.get<MealOff[]>("/api/mealoff")).data,
    enabled,
    refetchInterval: 20_000,
  });
}

export function useCreateMealOff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateMealOffRequest) =>
      (await api.post<MealOff>("/api/mealoff", body)).data,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["mealoff"] });
      void queryClient.invalidateQueries({ queryKey: ["invitations", "notifications"] });
    },
  });
}

export function useReviewMealOff() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: number; body: ReviewMealOffRequest }) =>
      (await api.put<MealOff>(`/api/mealoff/${id}/review`, body)).data,
    onSuccess: (updated) => {
      if (updated) {
        queryClient.setQueryData<MealOff[]>(["mealoff"], (rows) =>
          rows?.map((row) => (row.id === updated.id ? updated : row)),
        );
      }
      // Approved days change the meal sheet for every month that is loaded.
      void queryClient.invalidateQueries({ queryKey: ["mealoff"] });
      void queryClient.invalidateQueries({ queryKey: ["meals"] });
      void queryClient.invalidateQueries({ queryKey: ["mess"] });
      void queryClient.invalidateQueries({ queryKey: ["invitations", "notifications"] });
    },
  });
}
