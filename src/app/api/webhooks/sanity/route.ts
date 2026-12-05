import { createHmac, timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/server/supabase/server";
import { getDefaultClinicContext } from "@/lib/server/booking/management";

function verifySanitySignature(
  rawBody: string,
  signatureHeader: string | null,
  secret: string
): boolean {
  if (!signatureHeader) return false;
  // Sanity sends "t=<timestamp>,v1=<base64url_or_hex_hmac>"
  const parts = Object.fromEntries(
    signatureHeader.split(",").map((segment) => {
      const [k, ...rest] = segment.split("=");
      return [k.trim(), rest.join("=").trim()];
    })
  );
  if (!parts.t || !parts.v1) return false;

  const expected = createHmac("sha256", secret)
    .update(`${parts.t}.${rawBody}`)
    .digest("base64url");

  const a = Buffer.from(parts.v1);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  const secret = process.env.SANITY_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { ok: false, code: "WEBHOOK_NOT_CONFIGURED" },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const sig = request.headers.get("sanity-webhook-signature");
  if (!verifySanitySignature(rawBody, sig, secret)) {
    return NextResponse.json(
      { ok: false, code: "INVALID_SIGNATURE" },
      { status: 401 }
    );
  }

  const payload = JSON.parse(rawBody || "{}") as {
    _id?: string;
    _type?: string;
    operation?: string;
    slug?: { current?: string };
  };

  revalidateTag("sanity-clinic-content", "max");
  revalidatePath("/");
  revalidatePath("/services");
  revalidatePath("/about");
  revalidatePath("/contact");

  try {
    const db = createServiceRoleClient();
    const ctx = await getDefaultClinicContext(db);
    if (ctx && payload._id) {
      await db.from("knowledge_jobs").insert({
        clinic_id: ctx.clinicId,
        source_key: `sanity:${payload._type ?? "doc"}:${payload._id}`,
        action: payload.operation === "delete" ? "unpublish" : "publish",
        payload,
      });
    }
  } catch (err) {
    console.error("[POST /api/webhooks/sanity] queue error:", err);
  }

  return NextResponse.json({ ok: true });
}
