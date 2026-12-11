/**
 * Database email templates, one-off emails, server preview, and bulk email campaigns.
 */

export type EmailTemplateType = "AUTHENTICATION" | "SERVICE" | "MARKETING";

export interface EmailTemplate {
  id: string;
  name: string;
  subject: string;
  /** Handlebars source. */
  body: string;
  type: EmailTemplateType;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertEmailTemplatePayload {
  name: string;
  subject: string;
  body: string;
  type: EmailTemplateType;
}

export interface EmailAttachmentPayload {
  filename: string;
  /** Base64-encoded file bytes (no data: prefix required). */
  content: string;
  contentType?: string;
}

export interface SendEmailPayload {
  to: string;
  subject: string;
  html: string;
  preheader?: string;
  fromName?: string;
  attachments?: EmailAttachmentPayload[];
}

export interface EmailSegmentCount {
  id: string;
  label: string;
  hint: string;
  count: number;
}

export interface EmailPreviewSampleRecipient {
  email?: string;
  name?: string | null;
  userCode?: string | null;
  companyName?: string | null;
}

export interface EmailPreviewRequest {
  subject: string;
  bodyHtml: string;
  preheader?: string;
  sampleRecipient?: EmailPreviewSampleRecipient;
}

export interface EmailPreviewResponse {
  html: string;
  text: string;
  subject: string;
  preheader?: string;
  unknownVariables: string[];
}

export interface ResolveAudiencePayload {
  directEmail?: string;
  userIds?: string[];
  segments?: string[];
  pastedRaw?: string;
  exclusions?: {
    banned?: boolean;
    unverified?: boolean;
    optedOut?: boolean;
  };
}

export interface ServerResolvedRecipient {
  email: string;
  name: string | null;
  userId: string | null;
  userCode: string | null;
  companyName: string | null;
  sources: string[];
  flag?: "Banned" | "Unverified" | "No account";
}

export interface ResolveAudienceResponse {
  recipients: ServerResolvedRecipient[];
  total: number;
  excludedCount: number;
  excluded: { email: string; reason: "BANNED" | "UNVERIFIED" }[];
  duplicateCount: number;
  invalidCount: number;
  invalid: string[];
  exceedsCap: boolean;
  cap: number;
}

export type EmailCampaignStatus =
  | "QUEUED"
  | "SENDING"
  | "COMPLETED"
  | "CANCELLED"
  | "FAILED";

export type EmailCampaignRecipientStatus = "PENDING" | "SENT" | "FAILED";

export interface EmailCampaignCounts {
  total: number;
  pending: number;
  sent: number;
  failed: number;
}

export interface EmailCampaignAttachmentMeta {
  filename: string;
  contentType?: string;
  size: number;
}

export interface EmailCampaign {
  id: string;
  subject: string;
  preheader: string | null;
  fromName: string | null;
  status: EmailCampaignStatus;
  stoppedReason: string | null;
  createdById: string | null;
  createdByName: string | null;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  attachments: EmailCampaignAttachmentMeta[];
  counts: EmailCampaignCounts;
}

export interface EmailCampaignRecipient {
  id: string;
  email: string;
  name: string | null;
  userId: string | null;
  userCode: string | null;
  companyName: string | null;
  status: EmailCampaignRecipientStatus;
  error: string | null;
  sentAt: string | null;
}

export interface CreateEmailCampaignPayload extends ResolveAudiencePayload {
  subject: string;
  bodyHtml: string;
  preheader?: string;
  fromName?: string;
  attachments?: EmailAttachmentPayload[];
}

export interface EmailCampaignDetailResponse {
  campaign: EmailCampaign;
  recipients: EmailCampaignRecipient[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
