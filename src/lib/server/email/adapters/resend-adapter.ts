import { Resend } from "resend";
import type {
  EmailProviderAdapter,
  EmailSendRequest,
  EmailSendResult,
} from "../adapter";

export class ResendEmailAdapter implements EmailProviderAdapter {
  readonly vendor = "resend" as const;

  constructor(private readonly apiKey: string) {}

  async send(request: EmailSendRequest): Promise<EmailSendResult> {
    const resend = new Resend(this.apiKey);

    const result = await resend.emails.send(
      {
        from: request.from,
        to: request.to,
        subject: request.subject,
        text: request.text,
        html: request.html,
        attachments: request.attachments?.map((att) => ({
          filename: att.filename,
          content: Buffer.from(att.content, "utf8"),
          contentType: att.contentType,
        })),
      },
      request.idempotencyKey
        ? { idempotencyKey: request.idempotencyKey }
        : undefined
    );

    if (result.error) {
      throw new Error(result.error.message);
    }

    return { providerMessageId: result.data?.id ?? "" };
  }
}
