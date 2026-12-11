import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { discountsApi } from "@/lib/api/admin/discounts";
import { getApiErrorMessage } from "@/lib/api-error";
import type { UpsertDiscountPayload } from "@/types/discount";

export const DISCOUNTS_KEY = ["admin", "discounts"] as const;

export function useDiscounts(params?: { search?: string; status?: string }) {
  return useQuery({
    queryKey: [...DISCOUNTS_KEY, params ?? {}],
    queryFn: () => discountsApi.list(params),
  });
}

export function useDiscountDetail(id: string | null) {
  return useQuery({
    queryKey: [...DISCOUNTS_KEY, "detail", id],
    queryFn: () => discountsApi.getById(id!),
    enabled: Boolean(id),
  });
}

export function useCreateDiscount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpsertDiscountPayload) => discountsApi.create(payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: DISCOUNTS_KEY });
      toast.success("Discount code created.");
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to create discount code."));
    },
  });
}

export function useUpdateDiscount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string;
      payload: Partial<UpsertDiscountPayload>;
    }) => discountsApi.update(id, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: DISCOUNTS_KEY });
      toast.success("Discount code updated.");
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to update discount code."));
    },
  });
}

export function useDeleteDiscount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => discountsApi.remove(id),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: DISCOUNTS_KEY });
      toast.success(res.message || "Discount code removed.");
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to remove discount code."));
    },
  });
}
