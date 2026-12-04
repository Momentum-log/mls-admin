import apiClient from "../../index";
import type {
  BillingProfile,
  BillingSettingsStatus,
  FxSettingsUpdate,
  FxStatus,
  HiddenServices,
  HideRateRules,
  OssColumnMapping,
  OssFileInspection,
  OssImportPreview,
  OssRatesOverview,
  OssRateVersionDetail,
  PublishVatMatrixPayload,
  PublishVatMatrixResult,
  SaveOssRatesPayload,
  ShipmentTax,
  VatAlertSettings,
  VatBillingPolicy,
  VatMatrixOverview,
  VatMatrixVersion,
  VatReview,
  VatReviewFilter,
  VatReviewList,
  VatReviewResolveAction,
  VatSimulation,
  VatSimulationInput,
} from "@/types/vat";

export const getVatMatrix = async (): Promise<VatMatrixOverview> => {
  const { data } = await apiClient.get<VatMatrixOverview>("/admin/vat-matrix");
  return data;
};

export const getVatMatrixVersion = async (id: string): Promise<VatMatrixVersion> => {
  const { data } = await apiClient.get<VatMatrixVersion>(`/admin/vat-matrix/versions/${id}`);
  return data;
};

/** Publishes a new version; versions are never edited in place. */
export const publishVatMatrix = async (
  payload: PublishVatMatrixPayload,
): Promise<PublishVatMatrixResult> => {
  const { data } = await apiClient.post<PublishVatMatrixResult>("/admin/vat-matrix", payload);
  return data;
};

/** Publishes an old version's content as a new version. */
export const revertVatMatrix = async (
  id: string,
  reason: string,
): Promise<PublishVatMatrixResult> => {
  const { data } = await apiClient.post<PublishVatMatrixResult>(
    `/admin/vat-matrix/versions/${id}/revert`,
    { reason },
  );
  return data;
};

export const getVatReviews = async (status: VatReviewFilter): Promise<VatReviewList> => {
  const { data } = await apiClient.get<VatReviewList>("/admin/vat-reviews", {
    params: { status },
  });
  return data;
};

export const resolveVatReview = async (
  id: string,
  note: string,
  action?: VatReviewResolveAction,
): Promise<VatReview & { recheckOutcome?: string; message?: string }> => {
  const { data } = await apiClient.post<VatReview & { recheckOutcome?: string; message?: string }>(
    `/admin/vat-reviews/${id}/resolve`,
    { note, ...(action ? { action } : {}) },
  );
  return data;
};

export const getShipmentTax = async (shipmentId: string): Promise<ShipmentTax> => {
  const { data } = await apiClient.get<ShipmentTax>(`/admin/shipments/${shipmentId}/tax`);
  return data;
};

export const getFxStatus = async (): Promise<FxStatus> => {
  const { data } = await apiClient.get<FxStatus>("/admin/settings/fx");
  return data;
};

export const updateFxSettings = async (payload: FxSettingsUpdate): Promise<FxStatus> => {
  const { data } = await apiClient.put<FxStatus>("/admin/settings/fx", payload);
  return data;
};

/** Fetches the newest NBP rates now. */
export const refreshFxRates = async (): Promise<FxStatus> => {
  const { data } = await apiClient.post<FxStatus>("/admin/settings/fx/refresh");
  return data;
};

export const getHiddenServices = async (): Promise<HiddenServices> => {
  const { data } = await apiClient.get<{ hidden: HiddenServices }>("/admin/settings/hidden-services");
  return data.hidden;
};

/** Replaces the whole list. */
export const updateHiddenServices = async (hidden: HiddenServices): Promise<HiddenServices> => {
  const { data } = await apiClient.put<{ hidden: HiddenServices }>(
    "/admin/settings/hidden-services",
    { hidden },
  );
  return data.hidden;
};

export const getVatAlertSettings = async (): Promise<VatAlertSettings> => {
  const { data } = await apiClient.get<VatAlertSettings>("/admin/settings/vat-alerts");
  return data;
};

export const updateVatAlertSettings = async (emails: string[]): Promise<VatAlertSettings> => {
  const { data } = await apiClient.put<VatAlertSettings>("/admin/settings/vat-alerts", { emails });
  return data;
};

export const getBillingSettings = async (): Promise<BillingSettingsStatus> => {
  const { data } = await apiClient.get<BillingSettingsStatus>("/admin/settings/billing");
  return data;
};

export const updateBillingEnforced = async (enforced: boolean): Promise<BillingSettingsStatus> => {
  const { data } = await apiClient.put<BillingSettingsStatus>("/admin/settings/billing", {
    enforced,
  });
  return data;
};

export const getUserBillingProfile = async (userId: string): Promise<BillingProfile | null> => {
  const { data } = await apiClient.get<{ profile: BillingProfile | null }>(
    `/admin/users/${userId}/billing-profile`,
  );
  return data.profile;
};

export const getHideRules = async (): Promise<HideRateRules> => {
  const { data } = await apiClient.get<{ rules: HideRateRules }>("/admin/settings/hide-rules");
  return data.rules;
};

export const updateHideRules = async (rules: HideRateRules): Promise<HideRateRules> => {
  const { data } = await apiClient.put<{ rules: HideRateRules }>("/admin/settings/hide-rules", {
    rules,
  });
  return data.rules;
};

/** What VAT a journey gets under the live matrix, next to the built-in defaults. */
export const simulateVat = async (input: VatSimulationInput): Promise<VatSimulation> => {
  const { data } = await apiClient.post<VatSimulation>("/admin/vat-matrix/simulate", input);
  return data;
};

export const getVatPolicy = async (): Promise<VatBillingPolicy> => {
  const { data } = await apiClient.get<VatBillingPolicy>("/admin/settings/vat-policy");
  return data;
};

export const updateVatPolicy = async (payload: VatBillingPolicy): Promise<VatBillingPolicy> => {
  const { data } = await apiClient.put<VatBillingPolicy>("/admin/settings/vat-policy", payload);
  return data;
};

export const getOssRates = async (): Promise<OssRatesOverview> => {
  const { data } = await apiClient.get<OssRatesOverview>("/admin/vat/oss-rates");
  return data;
};

export const getOssRateVersion = async (id: string): Promise<OssRateVersionDetail> => {
  const { data } = await apiClient.get<OssRateVersionDetail>(`/admin/vat/oss-rates/versions/${id}`);
  return data;
};

export const inspectOssFile = async (payload: {
  fileBase64: string;
  filename: string;
  sheetName?: string;
  headerRow?: number;
}): Promise<OssFileInspection> => {
  const { data } = await apiClient.post<OssFileInspection>("/admin/vat/oss-rates/inspect", payload);
  return data;
};

export const previewOssImport = async (payload: {
  fileBase64: string;
  filename: string;
  mapping: OssColumnMapping;
}): Promise<OssImportPreview> => {
  const { data } = await apiClient.post<OssImportPreview>(
    "/admin/vat/oss-rates/preview-import",
    payload,
  );
  return data;
};

export const saveOssRates = async (payload: SaveOssRatesPayload) => {
  const { data } = await apiClient.post("/admin/vat/oss-rates", payload);
  return data;
};

export const revertOssRates = async (id: string, reason: string) => {
  const { data } = await apiClient.post(`/admin/vat/oss-rates/versions/${id}/revert`, { reason });
  return data;
};

export const deleteOssRateVersion = async (id: string) => {
  const { data } = await apiClient.delete(`/admin/vat/oss-rates/versions/${id}`);
  return data;
};

export const deleteInactiveOssVersions = async (): Promise<{ deletedCount: number }> => {
  const { data } = await apiClient.delete<{ deletedCount: number }>(
    "/admin/vat/oss-rates/versions/inactive",
  );
  return data;
};

export const exportViuDoCsv = async (year: number, quarter: 1 | 2 | 3 | 4): Promise<void> => {
  const response = await apiClient.get("/admin/vat/viu-do/export", {
    params: { year, quarter },
    responseType: "blob",
  });
  const blob = new Blob([response.data], { type: "text/csv;charset=utf-8;" });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `viu-do-oss-${year}-Q${quarter}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};
