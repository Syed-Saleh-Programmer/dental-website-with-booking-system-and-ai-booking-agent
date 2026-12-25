export type EmailVendor = "gmail" | "resend";

export interface EmailAttachment {
  filename: string;
  contentType: string;
  content: string;
}

export interface EmailSendRequest {
  from: string;
  to: string[];
  subject: string;
  text: string;
  html: string;
  idempotencyKey?: string;
  attachments?: EmailAttachment[];
}

export interface EmailSendResult {
  providerMessageId: string;
}

export interface EmailProviderAdapter {
  readonly vendor: EmailVendor;
  send(request: EmailSendRequest): Promise<EmailSendResult>;
}
