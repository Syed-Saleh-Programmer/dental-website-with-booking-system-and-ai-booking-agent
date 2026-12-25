import type { SupabaseClient } from "@supabase/supabase-js";
import { decryptSecret, encryptSecret } from "../calendar/crypto";
import type { EmailProviderAdapter, EmailVendor } from "./adapter";
import { GmailEmailAdapter } from "./adapters/gmail-adapter";
import { ResendEmailAdapter } from "./adapters/resend-adapter";

interface IntegrationConnectionRow {
  id: string;
  account_email: string | null;
  access_token_enc: string;
  refresh_token_enc: string | null;
  token_expires_at: string | null;
}

function buildGmailAdapter(
  db: SupabaseClient,
  conn: IntegrationConnectionRow,
  fallbackFrom: string
): { adapter: EmailProviderAdapter; senderEmail: string } {
  const senderEmail = conn.account_email || fallbackFrom;
  return {
    adapter: new GmailEmailAdapter({
      accessToken: decryptSecret(conn.access_token_enc),
      refreshToken: conn.refresh_token_enc
        ? decryptSecret(conn.refresh_token_enc)
        : null,
      tokenExpiresAt: conn.token_expires_at,
      senderEmail,
      onTokenRefreshed: async (accessToken, expiresAt) => {
        await db
          .from("integration_connections")
          .update({
            access_token_enc: encryptSecret(accessToken),
            token_expires_at: expiresAt,
          })
          .eq("id", conn.id);
      },
    }),
    senderEmail,
  };
}

async function findActiveGmailConnection(
  db: SupabaseClient,
  clinicId: string
): Promise<IntegrationConnectionRow | null> {
  const { data } = await db
    .from("integration_connections")
    .select("id, account_email, access_token_enc, refresh_token_enc, token_expires_at")
    .eq("clinic_id", clinicId)
    .eq("category", "email")
    .eq("vendor", "gmail")
    .eq("is_active", true)
    .order("updated_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  return data;
}

/**
 * Resolves the configured EmailProviderAdapter ('gmail' | 'resend') for a clinic,
 * falling back cleanly when one provider is unconfigured.
 */
export async function resolveEmailAdapter(
  db: SupabaseClient,
  clinicId: string,
  preferredVendor?: string | null
): Promise<{ adapter: EmailProviderAdapter; senderEmail: string } | null> {
  const vendor = (preferredVendor ||
    process.env.EMAIL_PROVIDER ||
    "resend") as EmailVendor;
  const fallbackFrom =
    process.env.RESEND_FROM_EMAIL || "appointments@drcrisferrari.com";

  if (vendor === "gmail") {
    const gmailConn = await findActiveGmailConnection(db, clinicId);
    if (gmailConn) return buildGmailAdapter(db, gmailConn, fallbackFrom);
  }

  if (process.env.RESEND_API_KEY) {
    return {
      adapter: new ResendEmailAdapter(process.env.RESEND_API_KEY),
      senderEmail: fallbackFrom,
    };
  }

  const gmailFallback = await findActiveGmailConnection(db, clinicId);
  if (gmailFallback) return buildGmailAdapter(db, gmailFallback, fallbackFrom);

  return null;
}
