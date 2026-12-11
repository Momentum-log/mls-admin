import apiClient from "../../index";
import { unwrapList } from "@/lib/api/_shared/envelope";
import type { Paged } from "@/types/api";
import type {
  CreateEmailCampaignPayload,
  EmailAttachmentPayload,
  EmailCampaign,
  EmailCampaignDetailResponse,
  EmailCampaignRecipientStatus,
  EmailPreviewRequest,
  EmailPreviewResponse,
  EmailSegmentCount,
  EmailTemplate,
  ResolveAudiencePayload,
  ResolveAudienceResponse,
  SendEmailPayload,
  UpsertEmailTemplatePayload,
} from "@/types/email-template";

/** Encodes a browser File into a base64 EmailAttachmentPayload. */
export const fileToBase64Attachment = (file: File): Promise<EmailAttachmentPayload> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const comma = result.indexOf(",");
      const base64 = comma >= 0 ? result.slice(comma + 1) : result;
      resolve({
        filename: file.name,
        content: base64,
        contentType: file.type || "application/octet-stream",
      });
    };
    reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
    reader.readAsDataURL(file);
  });

/** Every database template, most recently edited first. */
export const getEmailTemplates = async (): Promise<EmailTemplate[]> => {
  const { data } = await apiClient.get<unknown>("/admin/emails/templates");
  return unwrapList<EmailTemplate>(data, "templates").data;
};

/** Creates a template, or replaces the one with the same name. */
export const upsertEmailTemplate = async (
  payload: UpsertEmailTemplatePayload,
): Promise<void> => {
  await apiClient.post("/admin/emails/templates", payload);
};

/** Sends one email now, inside the MLS message layout. */
export const sendOneOffEmail = async (payload: SendEmailPayload): Promise<void> => {
  await apiClient.post("/admin/emails/send", payload);
};

/** Audience segments with live recipient counts. */
export const getEmailSegments = async (): Promise<EmailSegmentCount[]> => {
  const { data } = await apiClient.get<unknown>("/admin/emails/segments");
  return unwrapList<EmailSegmentCount>(data, "segments").data;
};

/** Server-rendered HTML and plain-text preview with sample variable values. */
export const previewEmail = async (
  payload: EmailPreviewRequest,
): Promise<EmailPreviewResponse> => {
  const { data } = await apiClient.post<EmailPreviewResponse>(
    "/admin/emails/preview",
    payload,
  );
  return data;
};

/** Dry-run audience merge, dedupe, exclusion and cap check. */
export const resolveEmailAudience = async (
  payload: ResolveAudiencePayload,
): Promise<ResolveAudienceResponse> => {
  const { data } = await apiClient.post<ResolveAudienceResponse>(
    "/admin/emails/campaigns/resolve",
    payload,
  );
  return data;
};

/** Queues a bulk email campaign (202 Accepted). */
export const createEmailCampaign = async (
  payload: CreateEmailCampaignPayload,
): Promise<EmailCampaign> => {
  const { data } = await apiClient.post<{ campaign: EmailCampaign }>(
    "/admin/emails/campaigns",
    payload,
  );
  return data.campaign;
};

/** Paginated list of bulk email campaigns with computed delivery counts. */
export const getEmailCampaigns = async (params?: {
  page?: number;
  limit?: number;
}): Promise<Paged<EmailCampaign>> => {
  const { data } = await apiClient.get<unknown>("/admin/emails/campaigns", {
    params,
  });
  return unwrapList<EmailCampaign>(data, "campaigns");
};

/** One campaign plus its paginated per-recipient statuses. */
export const getEmailCampaignDetail = async (
  id: string,
  params?: {
    page?: number;
    limit?: number;
    status?: EmailCampaignRecipientStatus;
  },
): Promise<EmailCampaignDetailResponse> => {
  const { data } = await apiClient.get<EmailCampaignDetailResponse>(
    `/admin/emails/campaigns/${encodeURIComponent(id)}`,
    { params },
  );
  return data;
};

/** Cancels a QUEUED or SENDING campaign. */
export const cancelEmailCampaign = async (id: string): Promise<EmailCampaign> => {
  const { data } = await apiClient.post<{ campaign: EmailCampaign }>(
    `/admin/emails/campaigns/${encodeURIComponent(id)}/cancel`,
  );
  return data.campaign;
};

/** Resumes a CANCELLED or FAILED campaign (resets FAILED recipients to PENDING). */
export const resumeEmailCampaign = async (id: string): Promise<EmailCampaign> => {
  const { data } = await apiClient.post<{ campaign: EmailCampaign }>(
    `/admin/emails/campaigns/${encodeURIComponent(id)}/resume`,
  );
  return data.campaign;
};
