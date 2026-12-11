import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { getApiErrorMessage } from "@/lib/api-error";
import {
  getGlobalCommissionSettings,
  updateGlobalCommissionSettings,
  getCarrierCommissionSettings,
  updateCarrierCommissionSettings,
  previewCommission,
  getDhlSettings,
  updateDhlSettings,
  getMomentumSettings,
  updateMomentumSettings,
  getReminderSettings,
  updateReminderSettings,
  getInvoiceExpiration,
  updateInvoiceExpiration,
  getPaymentGatewaySettings,
  updatePaymentGatewaySettings,
} from "@/lib/api/settings";
import {
  CarrierCommissionSettings,
  CommissionPreviewInput,
  DhlSettings,
  MomentumSettings,
  ReminderSettings,
  UpdatePaymentGatewaySettingsInput,
} from "@/types/settings";

export const useGlobalCommissionSettings = () => {
  return useQuery({
    queryKey: ["global-commission-settings"],
    queryFn: getGlobalCommissionSettings,
  });
};

export const useUpdateGlobalCommissionSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateGlobalCommissionSettings,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["global-commission-settings"],
      });
      queryClient.invalidateQueries({ queryKey: ["commission-preview"] });
      toast.success("Global commission settings updated");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Failed to update global settings"));
    },
  });
};

export const useCarrierCommissionSettings = (carrierId: string | null) => {
  return useQuery({
    queryKey: ["carrier-commission-settings", carrierId],
    queryFn: () => getCarrierCommissionSettings(carrierId!),
    enabled: !!carrierId,
  });
};

export const useUpdateCarrierCommissionSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      carrierId,
      payload,
    }: {
      carrierId: string;
      payload: Partial<CarrierCommissionSettings>;
    }) => updateCarrierCommissionSettings(carrierId, payload),
    onSuccess: (_data, { carrierId }) => {
      queryClient.invalidateQueries({ queryKey: ["carrier-commission-settings", carrierId] });
      queryClient.invalidateQueries({ queryKey: ["commission-preview"] });
      toast.success("Carrier commission saved");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Failed to save the carrier commission"));
    },
  });
};

/** Live calculator; null input means "not ready, do not ask". */
export const useCommissionPreview = (input: CommissionPreviewInput | null) => {
  return useQuery({
    queryKey: ["commission-preview", input],
    queryFn: () => previewCommission(input!),
    enabled: !!input,
    placeholderData: (previous) => previous,
  });
};

export const useDhlSettings = (enabled = true) => {
  return useQuery({ queryKey: ["dhl-settings"], queryFn: getDhlSettings, enabled });
};

export const useUpdateDhlSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<DhlSettings>) => updateDhlSettings(payload),
    onSuccess: (settings) => {
      queryClient.setQueryData(["dhl-settings"], settings);
      toast.success("DHL settings saved");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Failed to save DHL settings"));
    },
  });
};

export const useReminderSettings = (enabled = true) => {
  return useQuery({
    queryKey: ["reminder-settings"],
    queryFn: getReminderSettings,
    enabled,
  });
};

export const useUpdateReminderSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<ReminderSettings>) => updateReminderSettings(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reminder-settings"] });
      toast.success("Payment reminder settings saved");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Failed to save reminder settings"));
    },
  });
};

export const useInvoiceExpiration = () => {
  return useQuery({ queryKey: ["invoice-expiration"], queryFn: getInvoiceExpiration });
};

export const useUpdateInvoiceExpiration = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (hours: number) => updateInvoiceExpiration(hours),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoice-expiration"] });
      toast.success("Invoice payment window saved");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Failed to save the payment window"));
    },
  });
};

export const useMomentumSettings = () => {
  return useQuery({ queryKey: ["momentum-settings"], queryFn: getMomentumSettings });
};

export const useUpdateMomentumSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<MomentumSettings>) => updateMomentumSettings(payload),
    onSuccess: (settings) => {
      queryClient.setQueryData(["momentum-settings"], settings);
      toast.success("Momentum rates saved");
    },
    onError: (error) => {
      toast.error(getApiErrorMessage(error, "Failed to save Momentum rates"));
    },
  });
};

export const usePaymentGatewaySettings = (enabled = true) => {
  return useQuery({
    queryKey: ["payment-gateway-settings"],
    queryFn: getPaymentGatewaySettings,
    enabled,
  });
};

export const useUpdatePaymentGatewaySettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpdatePaymentGatewaySettingsInput) =>
      updatePaymentGatewaySettings(payload),
    onSuccess: (settings) => {
      queryClient.setQueryData(["payment-gateway-settings"], settings);
      toast.success("Payment gateway settings saved");
    },
    onError: (error) => {
      toast.error(
        getApiErrorMessage(error, "Failed to save payment gateway settings"),
      );
    },
  });
};
