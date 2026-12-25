export interface SmsSendRequest {
  toPhoneE164: string;
  body: string;
}

export interface SmsSendResult {
  providerMessageId: string;
}

export interface SmsProviderAdapter {
  readonly vendor: "twilio";
  isConfigured(): boolean;
  send(request: SmsSendRequest): Promise<SmsSendResult>;
}

/**
 * Strips non-ASCII characters and caps length at 160 chars to avoid Unicode
 * 70-char segment splitting and minimize SMS costs.
 */
export function sanitizeAsciiSmsBody(raw: string, maxChars = 160): string {
  const ascii = raw
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (ascii.length <= maxChars) return ascii;
  return `${ascii.slice(0, maxChars - 3).trimEnd()}...`;
}

export class TwilioSmsAdapter implements SmsProviderAdapter {
  readonly vendor = "twilio" as const;

  isConfigured(): boolean {
    return Boolean(
      process.env.TWILIO_ACCOUNT_SID &&
        process.env.TWILIO_AUTH_TOKEN &&
        process.env.TWILIO_FROM_NUMBER
    );
  }

  async send(request: SmsSendRequest): Promise<SmsSendResult> {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_FROM_NUMBER;

    if (!accountSid || !authToken || !fromNumber) {
      throw new Error("Twilio credentials are not configured.");
    }

    const cleanBody = sanitizeAsciiSmsBody(request.body, 160);
    const authHeader = Buffer.from(`${accountSid}:${authToken}`).toString(
      "base64"
    );

    const res = await fetch(
      `https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(
        accountSid
      )}/Messages.json`,
      {
        method: "POST",
        headers: {
          Authorization: `Basic ${authHeader}`,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          To: request.toPhoneE164,
          From: fromNumber,
          Body: cleanBody,
        }),
      }
    );

    const data = (await res.json().catch(() => ({}))) as {
      sid?: string;
      message?: string;
    };

    if (!res.ok || !data.sid) {
      throw new Error(data.message || "Twilio SMS send failed.");
    }

    return { providerMessageId: data.sid };
  }
}

export function getSmsAdapter(): SmsProviderAdapter {
  return new TwilioSmsAdapter();
}
