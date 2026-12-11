import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import {
  cancelEmailCampaign,
  createEmailCampaign,
  getEmailCampaignDetail,
  getEmailCampaigns,
  getEmailSegments,
  getEmailTemplates,
  previewEmail,
  resolveEmailAudience,
  resumeEmailCampaign,
  sendOneOffEmail,
  upsertEmailTemplate,
} from "@/lib/api/admin/email-templates";
import { getApiErrorMessage } from "@/lib/api-error";
import type {
  CreateEmailCampaignPayload,
  EmailCampaignRecipientStatus,
  EmailPreviewRequest,
  ResolveAudiencePayload,
  SendEmailPayload,
  UpsertEmailTemplatePayload,
} from "@/types/email-template";

export const useEmailTemplates = () => {
  return useQuery({ queryKey: ["email-templates"], queryFn: getEmailTemplates });
};

export const useUpsertEmailTemplate = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: UpsertEmailTemplatePayload) => upsertEmailTemplate(payload),
    onSuccess: () => toast.success("Template saved"),
    onError: (error) => toast.error(getApiErrorMessage(error, "Could not save the template")),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["email-templates"] }),
  });
};

export const useSendOneOffEmail = () => {
  return useMutation({
    mutationFn: (payload: SendEmailPayload) => sendOneOffEmail(payload),
    onSuccess: () => toast.success("Email sent"),
    onError: (error) => toast.error(getApiErrorMessage(error, "Could not send the email")),
  });
};

export const useEmailSegments = () => {
  return useQuery({
    queryKey: ["email-segments"],
    queryFn: getEmailSegments,
    staleTime: 60_000,
  });
};

export const useEmailPreview = () => {
  return useMutation({
    mutationFn: (payload: EmailPreviewRequest) => previewEmail(payload),
  });
};

export const useResolveEmailAudience = () => {
  return useMutation({
    mutationFn: (payload: ResolveAudiencePayload) => resolveEmailAudience(payload),
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "Could not resolve recipients")),
  });
};

export const useCreateEmailCampaign = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateEmailCampaignPayload) => createEmailCampaign(payload),
    onSuccess: (campaign) => {
      toast.success(
        `Campaign queued for ${campaign.counts.total} recipient${campaign.counts.total === 1 ? "" : "s"}`,
      );
      queryClient.invalidateQueries({ queryKey: ["email-campaigns"] });
    },
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "Could not start the campaign")),
  });
};

export const useEmailCampaigns = (params?: { page?: number; limit?: number }) => {
  return useQuery({
    queryKey: ["email-campaigns", params?.page ?? 1, params?.limit ?? 20],
    queryFn: () => getEmailCampaigns(params),
    refetchInterval: (query) => {
      const items = query.state.data?.data ?? [];
      const hasActive = items.some(
        (c) => c.status === "QUEUED" || c.status === "SENDING",
      );
      return hasActive ? 3000 : false;
    },
  });
};

export const useEmailCampaignDetail = (
  id: string | null,
  params?: {
    page?: number;
    limit?: number;
    status?: EmailCampaignRecipientStatus;
  },
) => {
  return useQuery({
    queryKey: [
      "email-campaign-detail",
      id,
      params?.page ?? 1,
      params?.limit ?? 50,
      params?.status ?? "ALL",
    ],
    queryFn: () => getEmailCampaignDetail(id!, params),
    enabled: !!id,
    refetchInterval: (query) => {
      const status = query.state.data?.campaign.status;
      return status === "QUEUED" || status === "SENDING" ? 3000 : false;
    },
  });
};

export const useCancelEmailCampaign = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => cancelEmailCampaign(id),
    onSuccess: () => toast.success("Campaign cancelled"),
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "Could not cancel the campaign")),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["email-campaigns"] });
      queryClient.invalidateQueries({ queryKey: ["email-campaign-detail"] });
    },
  });
};

export const useResumeEmailCampaign = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => resumeEmailCampaign(id),
    onSuccess: () => toast.success("Campaign resumed"),
    onError: (error) =>
      toast.error(getApiErrorMessage(error, "Could not resume the campaign")),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["email-campaigns"] });
      queryClient.invalidateQueries({ queryKey: ["email-campaign-detail"] });
    },
  });
};
