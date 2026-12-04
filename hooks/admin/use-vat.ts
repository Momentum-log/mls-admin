import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import {
  deleteInactiveOssVersions,
  deleteOssRateVersion,
  getBillingSettings,
  getFxStatus,
  getHiddenServices,
  getHideRules,
  getOssRates,
  getOssRateVersion,
  getShipmentTax,
  getUserBillingProfile,
  getVatAlertSettings,
  getVatMatrix,
  getVatMatrixVersion,
  getVatPolicy,
  getVatReviews,
  inspectOssFile,
  previewOssImport,
  publishVatMatrix,
  refreshFxRates,
  revertOssRates,
  saveOssRates,
  simulateVat,
  resolveVatReview,
  revertVatMatrix,
  updateBillingEnforced,
  updateFxSettings,
  updateHiddenServices,
  updateHideRules,
  updateVatAlertSettings,
  updateVatPolicy,
} from "@/lib/api/admin/vat";
import { getApiErrorMessage } from "@/lib/api-error";
import type {
  FxSettingsUpdate,
  HiddenServices,
  HideRateRules,
  PublishVatMatrixPayload,
  SaveOssRatesPayload,
  VatBillingPolicy,
  VatReviewFilter,
  VatReviewResolveAction,
} from "@/types/vat";

const MATRIX_KEY = ["vat-matrix"];
const REVIEWS_KEY = ["vat-reviews"];
const FX_KEY = ["fx-status"];
const HIDDEN_KEY = ["hidden-services"];
const HIDE_RULES_KEY = ["hide-rate-rules"];
const ALERTS_KEY = ["vat-alert-settings"];
const BILLING_KEY = ["billing-settings"];
const POLICY_KEY = ["vat-billing-policy"];
const OSS_RATES_KEY = ["oss-vat-rates"];

export const useVatMatrix = () => useQuery({ queryKey: MATRIX_KEY, queryFn: getVatMatrix });

export const useVatMatrixVersion = (id: string | null) =>
  useQuery({
    queryKey: [...MATRIX_KEY, "version", id],
    queryFn: () => getVatMatrixVersion(id as string),
    enabled: !!id,
  });

const useMatrixMutation = <V,>(
  mutationFn: (variables: V) => Promise<unknown>,
  success: string,
  failure: string,
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => toast.success(success),
    onError: (error) => toast.error(getApiErrorMessage(error, failure)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: MATRIX_KEY }),
  });
};

export const usePublishVatMatrix = () =>
  useMatrixMutation(
    (payload: PublishVatMatrixPayload) => publishVatMatrix(payload),
    "New VAT matrix version is live",
    "Could not publish the VAT matrix",
  );

export const useRevertVatMatrix = () =>
  useMatrixMutation(
    ({ id, reason }: { id: string; reason: string }) => revertVatMatrix(id, reason),
    "Reverted: the old cells are live as a new version",
    "Could not revert the VAT matrix",
  );

/** Refreshed every minute so the sidebar badge follows new alerts. */
export const useVatReviews = (status: VatReviewFilter, enabled = true) =>
  useQuery({
    queryKey: [...REVIEWS_KEY, status],
    queryFn: () => getVatReviews(status),
    enabled,
    refetchInterval: 60_000,
  });

export const useResolveVatReview = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      note,
      action,
    }: {
      id: string;
      note: string;
      action?: VatReviewResolveAction;
    }) => resolveVatReview(id, note, action),
    onSuccess: (res) => {
      if (res?.recheckOutcome && res.recheckOutcome !== "VALID") {
        toast.error(res.message ?? `VIES returned ${res.recheckOutcome}`);
      } else {
        toast.success("Review resolved");
      }
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Could not resolve the review")),
    onSettled: () => queryClient.invalidateQueries({ queryKey: REVIEWS_KEY }),
  });
};

export const useShipmentTax = (shipmentId: string | null) =>
  useQuery({
    queryKey: ["shipment-tax", shipmentId],
    queryFn: () => getShipmentTax(shipmentId as string),
    enabled: !!shipmentId,
  });

export const useFxStatus = (enabled = true) =>
  useQuery({ queryKey: FX_KEY, queryFn: getFxStatus, enabled });

export const useUpdateFxSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: FxSettingsUpdate) => updateFxSettings(payload),
    onSuccess: (status) => {
      queryClient.setQueryData(FX_KEY, status);
      toast.success("Exchange-rate settings saved");
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Could not save the settings")),
  });
};

export const useRefreshFxRates = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: refreshFxRates,
    onSuccess: (status) => {
      queryClient.setQueryData(FX_KEY, status);
      toast.success("Rates refreshed from NBP");
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Could not reach NBP")),
  });
};

export const useHiddenServices = (enabled = true) =>
  useQuery({ queryKey: HIDDEN_KEY, queryFn: getHiddenServices, enabled });

export const useUpdateHiddenServices = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (hidden: HiddenServices) => updateHiddenServices(hidden),
    onSuccess: (hidden) => {
      queryClient.setQueryData(HIDDEN_KEY, hidden);
      toast.success("Hidden services saved");
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Could not save the list")),
  });
};

export const useVatAlertSettings = (enabled = true) =>
  useQuery({ queryKey: ALERTS_KEY, queryFn: getVatAlertSettings, enabled });

export const useUpdateVatAlertSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (emails: string[]) => updateVatAlertSettings(emails),
    onSuccess: (settings) => {
      queryClient.setQueryData(ALERTS_KEY, settings);
      toast.success("Alert recipients saved");
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Could not save the recipients")),
  });
};

export const useBillingSettings = (enabled = true) =>
  useQuery({ queryKey: BILLING_KEY, queryFn: getBillingSettings, enabled });

export const useUpdateBillingEnforced = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (enforced: boolean) => updateBillingEnforced(enforced),
    onSuccess: (status) => {
      queryClient.setQueryData(BILLING_KEY, status);
      toast.success("Billing setting saved");
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Could not save the setting")),
  });
};

export const useUserBillingProfile = (userId: string | null) =>
  useQuery({
    queryKey: ["user-billing-profile", userId],
    queryFn: () => getUserBillingProfile(userId as string),
    enabled: !!userId,
  });

export const useHideRules = (enabled = true) =>
  useQuery({ queryKey: HIDE_RULES_KEY, queryFn: getHideRules, enabled });

export const useUpdateHideRules = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (rules: HideRateRules) => updateHideRules(rules),
    onSuccess: (rules) => {
      queryClient.setQueryData(HIDE_RULES_KEY, rules);
      toast.success("Hiding rules saved");
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Could not save the rules")),
  });
};

export const useSimulateVat = () =>
  useMutation({
    mutationFn: simulateVat,
    onError: (error) => toast.error(getApiErrorMessage(error, "Could not run the simulation")),
  });

export const useVatPolicy = (enabled = true) =>
  useQuery({ queryKey: POLICY_KEY, queryFn: getVatPolicy, enabled });

export const useUpdateVatPolicy = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: VatBillingPolicy) => updateVatPolicy(payload),
    onSuccess: (policy) => {
      queryClient.setQueryData(POLICY_KEY, policy);
      toast.success("VAT billing policy saved");
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Could not save VAT billing policy")),
  });
};

export const useOssRates = () => useQuery({ queryKey: OSS_RATES_KEY, queryFn: getOssRates });

export const useOssRateVersion = (id: string | null) =>
  useQuery({
    queryKey: [...OSS_RATES_KEY, "version", id],
    queryFn: () => getOssRateVersion(id as string),
    enabled: !!id,
  });

export const useInspectOssFile = () =>
  useMutation({
    mutationFn: inspectOssFile,
    onError: (error) => toast.error(getApiErrorMessage(error, "Could not read the file")),
  });

export const usePreviewOssImport = () =>
  useMutation({
    mutationFn: previewOssImport,
    onError: (error) => toast.error(getApiErrorMessage(error, "Could not parse the mapped columns")),
  });

export const useSaveOssRates = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: SaveOssRatesPayload) => saveOssRates(payload),
    onSuccess: (_res, variables) =>
      toast.success(
        variables.mode === "REPLACE_ACTIVE"
          ? "Active OSS VAT rates replaced"
          : "New OSS VAT rates version published",
      ),
    onError: (error) => toast.error(getApiErrorMessage(error, "Could not save OSS VAT rates")),
    onSettled: () => queryClient.invalidateQueries({ queryKey: OSS_RATES_KEY }),
  });
};

export const useRevertOssRates = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => revertOssRates(id, reason),
    onSuccess: () => toast.success("OSS VAT rates reverted as a new version"),
    onError: (error) => toast.error(getApiErrorMessage(error, "Could not revert OSS VAT rates")),
    onSettled: () => queryClient.invalidateQueries({ queryKey: OSS_RATES_KEY }),
  });
};

export const useDeleteOssRateVersion = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteOssRateVersion(id),
    onSuccess: () => toast.success("Old OSS version deleted"),
    onError: (error) => toast.error(getApiErrorMessage(error, "Could not delete OSS version")),
    onSettled: () => queryClient.invalidateQueries({ queryKey: OSS_RATES_KEY }),
  });
};

export const useDeleteInactiveOssVersions = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteInactiveOssVersions,
    onSuccess: (res) => toast.success(`Deleted ${res.deletedCount} old OSS version(s)`),
    onError: (error) => toast.error(getApiErrorMessage(error, "Could not prune old OSS versions")),
    onSettled: () => queryClient.invalidateQueries({ queryKey: OSS_RATES_KEY }),
  });
};
