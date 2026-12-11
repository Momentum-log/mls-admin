import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  companySettingsApi,
  type CompanySettings,
} from "@/lib/api/admin/company";
import { getApiErrorMessage } from "@/lib/api-error";

export const COMPANY_SETTINGS_KEY = ["admin", "settings", "company"] as const;

export function useCompanySettings(enabled = true) {
  return useQuery({
    queryKey: COMPANY_SETTINGS_KEY,
    queryFn: companySettingsApi.get,
    enabled,
  });
}

export function useUpdateCompanySettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CompanySettings) =>
      companySettingsApi.update(payload),
    onSuccess: (updated) => {
      qc.setQueryData(COMPANY_SETTINGS_KEY, updated);
      toast.success("Company invoice details saved.");
    },
    onError: (err) => {
      toast.error(getApiErrorMessage(err, "Failed to save company details."));
    },
  });
}
