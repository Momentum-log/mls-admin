import apiClient from "@/lib/api";

export interface CompanySettings {
  companyName: string;
  street: string;
  buildingNumber: string;
  apartmentNumber?: string | null;
  postalCode: string;
  city: string;
  countryCode: string;
  nip?: string | null;
  email?: string | null;
  phone?: string | null;
}

export const companySettingsApi = {
  get: async (): Promise<CompanySettings> => {
    const { data } = await apiClient.get<CompanySettings>(
      "/admin/settings/company",
    );
    return data;
  },
  update: async (payload: CompanySettings): Promise<CompanySettings> => {
    const { data } = await apiClient.put<CompanySettings>(
      "/admin/settings/company",
      payload,
    );
    return data;
  },
};
