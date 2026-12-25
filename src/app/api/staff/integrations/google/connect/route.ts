import { createHmac, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { requireStaffApiContext, staffJson } from "@/lib/server/staff/auth";

const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";

function signState(payload: Record<string, string>): string {
  const secret =
    process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "dev-google-oauth-state";
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = createHmac("sha256", secret).update(encoded).digest("base64url");
  return `${encoded}.${sig}`;
}

export async function GET(request: NextRequest) {
  const auth = await requireStaffApiContext({ roles: ["admin", "manager"] });
  if (!auth.ok) return auth.response;

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI ||
    `${request.nextUrl.origin}/api/staff/integrations/google/callback`;

  if (!clientId) {
    return staffJson(
      {
        ok: false,
        code: "GOOGLE_NOT_CONFIGURED",
        message: "GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET must be set to connect Google.",
      },
      503
    );
  }

  const mode = request.nextUrl.searchParams.get("mode") || "both";
  const providerId = request.nextUrl.searchParams.get("providerId") || "";

  const scopes: string[] = [
    "https://www.googleapis.com/auth/userinfo.email",
  ];
  if (mode === "calendar" || mode === "both") {
    scopes.push("https://www.googleapis.com/auth/calendar.events");
    scopes.push("https://www.googleapis.com/auth/calendar.readonly");
  }
  if (mode === "gmail" || mode === "both") {
    scopes.push("https://www.googleapis.com/auth/gmail.send");
  }

  const state = signState({
    clinicId: auth.ctx.clinicId,
    userId: auth.ctx.userId,
    mode,
    providerId,
    nonce: randomBytes(8).toString("hex"),
  });

  const url = new URL(GOOGLE_AUTH_URL);
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", scopes.join(" "));
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "consent");
  url.searchParams.set("state", state);

  return NextResponse.redirect(url.toString());
}
