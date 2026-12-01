import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import {
  downloadShipmentLabel,
  getFulfilmentQueue,
  getFulfilmentSettings,
  resendManualLabelEmail,
  updateFulfilmentSettings,
  uploadManualLabel,
} from "@/lib/api/admin/fulfilment";
import { getApiErrorMessage } from "@/lib/api-error";
import type { FulfilmentSettings, ManualLabelPayload } from "@/types/fulfilment";

const QUEUE_KEY = ["fulfilment-queue"];
const SETTINGS_KEY = ["fulfilment-settings"];

/**
 * The queue is re-read every minute so the sidebar count and the page follow
 * new payments without a reload.
 */
export const useFulfilmentQueue = (enabled = true) =>
  useQuery({
    queryKey: QUEUE_KEY,
    queryFn: getFulfilmentQueue,
    enabled,
    refetchInterval: 60_000,
  });

export const useUploadManualLabel = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ shipmentId, payload }: { shipmentId: string; payload: ManualLabelPayload }) =>
      uploadManualLabel(shipmentId, payload),
    onSuccess: (result) => toast.success(result.message, { duration: 6000 }),
    onError: (error) => toast.error(getApiErrorMessage(error, "Could not save the label")),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: QUEUE_KEY });
      queryClient.invalidateQueries({ queryKey: ["shipments"] });
    },
  });
};

export const useFulfilmentSettings = () =>
  useQuery({ queryKey: SETTINGS_KEY, queryFn: getFulfilmentSettings });

export const useUpdateFulfilmentSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: Partial<FulfilmentSettings>) => updateFulfilmentSettings(payload),
    onSuccess: (settings) => {
      queryClient.setQueryData(SETTINGS_KEY, settings);
      toast.success("Fulfilment settings saved");
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "Could not save the fulfilment settings")),
  });
};

/** Downloads a stored shipping label PDF via the authenticated admin endpoint and opens it. */
export const useDownloadShipmentLabel = () =>
  useMutation({
    mutationFn: async ({
      shipmentId,
      reference,
    }: {
      shipmentId: string;
      reference?: string | null;
    }) => {
      const blob = await downloadShipmentLabel(shipmentId);
      const url = URL.createObjectURL(blob);
      const fileName = `MLS-${reference || "LABEL"}.pdf`.toUpperCase();
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "Could not download the shipping label")),
  });

/** Resends the customer's shipping label email (with the stored PDF attached when available). */
export const useResendManualLabelEmail = () =>
  useMutation({
    mutationFn: (shipmentId: string) => resendManualLabelEmail(shipmentId),
    onSuccess: (result) => toast.success(result.message),
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "Could not resend the label email")),
  });
