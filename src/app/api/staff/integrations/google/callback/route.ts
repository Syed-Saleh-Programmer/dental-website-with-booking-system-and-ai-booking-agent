import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { encryptSecret } from "@/lib/server/calendar/crypto";
import { pullCalendarBusyBlocks } from "@/lib/server/calendar/registry";
import { requireStaffApiContext } from "@/lib/server/staff/auth";
import { createServiceRoleClient } from "@/lib/server/supabase/server";

function verifyState(state: string): Record<string, string> | null {
  const [encoded, sig] = state.split(".");
  if (!encoded || !sig) return null;
  const secret =
    process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "dev-google-oauth-state";
  const expected = createHmac("sha256", secret).update(encoded).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const auth = await requireStaffApiContext({ roles: ["admin", "manager"] });
  if (!auth.ok) {
    return NextResponse.redirect(new URL("/staff/login", request.url));
  }

  const code = request.nextUrl.searchParams.get("code");
  const stateParam = request.nextUrl.searchParams.get("state");
  const errParam = request.nextUrl.searchParams.get("error");

  const settingsUrl = new URL("/staff/settings", request.url);

  if (errParam || !code || !stateParam) {
    settingsUrl.searchParams.set("integrationError", errParam || "OAuth cancelled");
    return NextResponse.redirect(settingsUrl);
  }

  const state = verifyState(stateParam);
  if (!state || state.clinicId !== auth.ctx.clinicId) {
    settingsUrl.searchParams.set("integrationError", "Invalid OAuth state");
    return NextResponse.redirect(settingsUrl);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI ||
    `${request.nextUrl.origin}/api/staff/integrations/google/callback`;

  if (!clientId || !clientSecret) {
    settingsUrl.searchParams.set("integrationError", "Missing Google OAuth config");
    return NextResponse.redirect(settingsUrl);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = (await tokenRes.json()) as {
      access_token?: string;
      refresh_token?: string;
      expires_in?: number;
      scope?: string;
      error_description?: string;
    };

    if (!tokenRes.ok || !tokenData.access_token) {
      throw new Error(tokenData.error_description || "Token exchange failed.");
    }

    const userInfoRes = await fetch(
      "https://www.googleapis.com/oauth2/v2/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }
    );
    const userInfo = (await userInfoRes.json().catch(() => ({}))) as {
      email?: string;
    };

    const accountEmail = userInfo.email || "";
    const expiresAt = tokenData.expires_in
      ? new Date(Date.now() + tokenData.expires_in * 1000).toISOString()
      : null;
    const accessEnc = encryptSecret(tokenData.access_token);
    const refreshEnc = tokenData.refresh_token
      ? encryptSecret(tokenData.refresh_token)
      : null;

    const db = createServiceRoleClient();
    const grantedScope = tokenData.scope || "";
    const mode = state.mode || "both";

    if (
      mode === "calendar" ||
      mode === "both" ||
      grantedScope.includes("calendar")
    ) {
      await db.from("integration_connections").upsert(
        {
          clinic_id: auth.ctx.clinicId,
          provider_id: state.providerId || null,
          category: "calendar",
          vendor: "google_calendar",
          account_email: accountEmail,
          external_resource_id: "primary",
          external_resource_name: accountEmail
            ? `${accountEmail} (Primary)`
            : "Primary Google Calendar",
          access_token_enc: accessEnc,
          ...(refreshEnc ? { refresh_token_enc: refreshEnc } : {}),
          token_expires_at: expiresAt,
          sync_direction: "two_way",
          is_active: true,
          last_error: null,
        },
        {
          onConflict: "clinic_id,category,vendor,external_resource_id",
        }
      );

      await pullCalendarBusyBlocks(db, auth.ctx.clinicId).catch((err) =>
        console.error("[google oauth] initial busy-block pull error:", err)
      );
    }

    if (mode === "gmail" || mode === "both" || grantedScope.includes("gmail.send")) {
      await db.from("integration_connections").upsert(
        {
          clinic_id: auth.ctx.clinicId,
          provider_id: null,
          category: "email",
          vendor: "gmail",
          account_email: accountEmail,
          external_resource_id: accountEmail || "gmail-primary",
          external_resource_name: accountEmail || "Connected Gmail",
          access_token_enc: accessEnc,
          ...(refreshEnc ? { refresh_token_enc: refreshEnc } : {}),
          token_expires_at: expiresAt,
          sync_direction: "outbound_only",
          is_active: true,
          last_error: null,
        },
        {
          onConflict: "clinic_id,category,vendor,external_resource_id",
        }
      );
    }

    settingsUrl.searchParams.set("integrationConnected", "google");
    return NextResponse.redirect(settingsUrl);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Google connection failed";
    settingsUrl.searchParams.set("integrationError", msg);
    return NextResponse.redirect(settingsUrl);
  }
}
