import apiClient from "@/lib/api";
import type { DiscountCode, UpsertDiscountPayload } from "@/types/discount";

export const discountsApi = {
  list: async (params?: {
    search?: string;
    status?: string;
  }): Promise<DiscountCode[]> => {
    const { data } = await apiClient.get<{ discounts: DiscountCode[] }>(
      "/admin/discounts",
      { params },
    );
    return data.discounts ?? [];
  },

  getById: async (id: string): Promise<DiscountCode> => {
    const { data } = await apiClient.get<DiscountCode>(
      `/admin/discounts/${id}`,
    );
    return data;
  },

  create: async (payload: UpsertDiscountPayload): Promise<DiscountCode> => {
    const { data } = await apiClient.post<DiscountCode>(
      "/admin/discounts",
      payload,
    );
    return data;
  },

  update: async (
    id: string,
    payload: Partial<UpsertDiscountPayload>,
  ): Promise<DiscountCode> => {
    const { data } = await apiClient.put<DiscountCode>(
      `/admin/discounts/${id}`,
      payload,
    );
    return data;
  },

  remove: async (id: string): Promise<{ deleted?: boolean; deactivated?: boolean; message?: string }> => {
    const { data } = await apiClient.delete(`/admin/discounts/${id}`);
    return data;
  },
};
