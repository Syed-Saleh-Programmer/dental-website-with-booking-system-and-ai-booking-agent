import type {
  EmailProviderAdapter,
  EmailSendRequest,
  EmailSendResult,
} from "../adapter";

const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const GMAIL_SEND_ENDPOINT =
  "https://gmail.googleapis.com/gmail/v1/users/me/messages/send";

export interface GmailAdapterCredentials {
  accessToken: string;
  refreshToken: string | null;
  tokenExpiresAt: string | null;
  senderEmail?: string | null;
  onTokenRefreshed?: (accessToken: string, expiresAt: string | null) => Promise<void>;
}

/**
 * Encodes an RFC-2822 MIME message (multipart/mixed when attachments exist,
 * otherwise multipart/alternative) into base64url for Gmail REST API `raw` upload.
 */
export function buildGmailMimeRaw(request: EmailSendRequest): string {
  const mixedBoundary = `mixed_${Date.now().toString(36)}`;
  const altBoundary = `alt_${Date.now().toString(36)}`;
  const toHeader = request.to.join(", ");
  const hasAttachments = Boolean(request.attachments && request.attachments.length > 0);

  const lines: string[] = [
    `From: ${request.from}`,
    `To: ${toHeader}`,
    `Subject: ${request.subject}`,
    "MIME-Version: 1.0",
  ];

  if (hasAttachments) {
    lines.push(`Content-Type: multipart/mixed; boundary="${mixedBoundary}"`, "", `--${mixedBoundary}`);
  }

  lines.push(
    `Content-Type: multipart/alternative; boundary="${altBoundary}"`,
    "",
    `--${altBoundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: 7bit",
    "",
    request.text,
    "",
    `--${altBoundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: 7bit",
    "",
    request.html,
    "",
    `--${altBoundary}--`
  );

  if (hasAttachments) {
    for (const att of request.attachments ?? []) {
      const b64 = Buffer.from(att.content, "utf8").toString("base64");
      lines.push(
        "",
        `--${mixedBoundary}`,
        `Content-Type: ${att.contentType}; name="${att.filename}"`,
        `Content-Disposition: attachment; filename="${att.filename}"`,
        "Content-Transfer-Encoding: base64",
        "",
        b64
      );
    }
    lines.push("", `--${mixedBoundary}--`);
  }

  return Buffer.from(lines.join("\r\n"), "utf8").toString("base64url");
}

export class GmailEmailAdapter implements EmailProviderAdapter {
  readonly vendor = "gmail" as const;

  constructor(private readonly creds: GmailAdapterCredentials) {}

  private async ensureFreshAccessToken(): Promise<string> {
    const expiresSoon =
      this.creds.tokenExpiresAt !== null &&
      Date.parse(this.creds.tokenExpiresAt) <= Date.now() + 90_000;

    if (!expiresSoon && this.creds.accessToken) {
      return this.creds.accessToken;
    }

    if (!this.creds.refreshToken) {
      return this.creds.accessToken;
    }

    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      throw new Error("Google OAuth credentials are not configured for Gmail.");
    }

    const res = await fetch(GOOGLE_TOKEN_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: this.creds.refreshToken,
        grant_type: "refresh_token",
      }),
    });

    const data = (await res.json()) as {
      access_token?: string;
      expires_in?: number;
      error?: string;
    };

    if (!res.ok || !data.access_token) {
      throw new Error(data.error || "Failed to refresh Gmail OAuth token.");
    }

    const expiresAt = data.expires_in
      ? new Date(Date.now() + data.expires_in * 1000).toISOString()
      : null;

    if (this.creds.onTokenRefreshed) {
      await this.creds.onTokenRefreshed(data.access_token, expiresAt);
    }

    return data.access_token;
  }

  async send(request: EmailSendRequest): Promise<EmailSendResult> {
    const accessToken = await this.ensureFreshAccessToken();
    const fromHeader = this.creds.senderEmail || request.from;
    const raw = buildGmailMimeRaw({ ...request, from: fromHeader });

    const res = await fetch(GMAIL_SEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw }),
    });

    const data = (await res.json().catch(() => ({}))) as {
      id?: string;
      error?: { message?: string };
    };

    if (!res.ok || !data.id) {
      throw new Error(data.error?.message || "Gmail API send failed.");
    }

    return { providerMessageId: data.id };
  }
}
