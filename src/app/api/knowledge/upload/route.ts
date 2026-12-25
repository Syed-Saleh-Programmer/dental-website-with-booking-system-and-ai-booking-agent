import { NextRequest } from "next/server";
import { z } from "zod";
import {
  KNOWLEDGE_STORAGE_BUCKET,
  ingestUploadedKnowledgeFile,
  type KnowledgeCategory,
} from "@/lib/server/ai/ingest";
import { requireStaffApiContext, staffJson } from "@/lib/server/staff/auth";
import { createServiceRoleClient } from "@/lib/server/supabase/server";

const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/webp",
  "text/plain",
  "text/markdown",
]);

const PatchSourceSchema = z.object({
  sourceId: z.string().uuid(),
  approvalStatus: z.enum(["approved", "disabled"]),
});

export async function GET() {
  const auth = await requireStaffApiContext({ roles: ["admin", "manager"] });
  if (!auth.ok) return auth.response;

  try {
    const db = createServiceRoleClient();
    const [sourcesRes, chunksRes, jobsRes] = await Promise.all([
      db
        .from("knowledge_sources")
        .select(
          "id, source_key, locale, title, source_url, source_type, category, revision, approval_status, is_active, storage_bucket, storage_path, mime_type, file_size_bytes, published_at, updated_at"
        )
        .eq("clinic_id", auth.ctx.clinicId)
        .eq("is_active", true)
        .order("updated_at", { ascending: false })
        .limit(100),
      db
        .from("knowledge_chunks")
        .select("source_id")
        .eq("clinic_id", auth.ctx.clinicId)
        .eq("is_active", true),
      db
        .from("knowledge_jobs")
        .select("id, source_key, action, status, attempts, last_error, created_at")
        .eq("clinic_id", auth.ctx.clinicId)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

    if (sourcesRes.error) throw sourcesRes.error;

    const chunkCounts = new Map<string, number>();
    for (const c of chunksRes.data ?? []) {
      chunkCounts.set(c.source_id, (chunkCounts.get(c.source_id) ?? 0) + 1);
    }

    const enriched = await Promise.all(
      (sourcesRes.data ?? []).map(async (src) => {
        let downloadUrl: string | null = null;
        if (src.storage_bucket && src.storage_path) {
          const { data: signed } = await db.storage
            .from(src.storage_bucket)
            .createSignedUrl(src.storage_path, 3600);
          downloadUrl = signed?.signedUrl ?? null;
        }
        return {
          ...src,
          chunkCount: chunkCounts.get(src.id) ?? 0,
          downloadUrl,
        };
      })
    );

    return staffJson({
      ok: true,
      sources: enriched,
      jobs: jobsRes.data ?? [],
    });
  } catch (err) {
    console.error("[GET /api/knowledge/upload] error:", err);
    return staffJson(
      { ok: false, code: "INTERNAL_ERROR", message: "Unable to load knowledge sources." },
      500
    );
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireStaffApiContext({ roles: ["admin", "manager"] });
  if (!auth.ok) return auth.response;

  try {
    const contentType = request.headers.get("content-type") || "";
    const db = createServiceRoleClient();

    let title = "";
    let category: KnowledgeCategory = "general";
    let locale: "en" | "es" | "pt" = "en";
    let sourceUrl = "/services";
    let rawText = "";
    let fileInput: { buffer: Buffer; mimeType: string; filename: string } | undefined;

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      title = String(formData.get("title") || "").trim();
      category = (String(formData.get("category") || "general") as KnowledgeCategory) || "general";
      locale = (String(formData.get("locale") || "en") as "en" | "es" | "pt") || "en";
      sourceUrl = String(formData.get("sourceUrl") || "/services").trim();
      rawText = String(formData.get("rawText") || "").trim();

      const uploaded = formData.get("file");
      if (uploaded && uploaded instanceof File && uploaded.size > 0) {
        if (uploaded.size > 15 * 1024 * 1024) {
          return staffJson(
            { ok: false, code: "FILE_TOO_LARGE", message: "Maximum upload size is 15 MB." },
            400
          );
        }
        const mimeType = uploaded.type || "application/octet-stream";
        if (!ALLOWED_MIME_TYPES.has(mimeType) && !uploaded.name.endsWith(".md")) {
          return staffJson(
            {
              ok: false,
              code: "UNSUPPORTED_FILE",
              message: "Upload a PDF, PNG/JPG/WebP image, or TXT/Markdown file.",
            },
            400
          );
        }
        const arrayBuf = await uploaded.arrayBuffer();
        fileInput = {
          buffer: Buffer.from(arrayBuf),
          mimeType: uploaded.name.endsWith(".md") ? "text/markdown" : mimeType,
          filename: uploaded.name,
        };
        if (!title) {
          title = uploaded.name.replace(/\.[^.]+$/, "");
        }
      }
    } else {
      const body = (await request.json().catch(() => null)) as {
        title?: string;
        category?: KnowledgeCategory;
        locale?: "en" | "es" | "pt";
        sourceUrl?: string;
        rawText?: string;
      } | null;
      if (!body) {
        return staffJson(
          { ok: false, code: "VALIDATION_ERROR", message: "Invalid payload." },
          400
        );
      }
      title = String(body.title || "").trim();
      category = body.category || "general";
      locale = body.locale || "en";
      sourceUrl = String(body.sourceUrl || "/services").trim();
      rawText = String(body.rawText || "").trim();
    }

    if (!title || (!fileInput && !rawText)) {
      return staffJson(
        {
          ok: false,
          code: "VALIDATION_ERROR",
          message: "Provide a document title and either a file (PDF/image/text) or text content.",
        },
        400
      );
    }

    const result = await ingestUploadedKnowledgeFile(db, {
      clinicId: auth.ctx.clinicId,
      title,
      category,
      locale,
      sourceUrl,
      uploadedByUserId: auth.ctx.userId,
      file: fileInput,
      rawText: rawText || undefined,
    });

    return staffJson({ ok: true, result }, 201);
  } catch (err) {
    console.error("[POST /api/knowledge/upload] error:", err);
    return staffJson(
      {
        ok: false,
        code: "INGEST_FAILED",
        message: err instanceof Error ? err.message : "Knowledge ingestion failed.",
      },
      500
    );
  }
}

export async function PATCH(request: NextRequest) {
  const auth = await requireStaffApiContext({ roles: ["admin", "manager"] });
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json().catch(() => null);
    const parsed = PatchSourceSchema.safeParse(body);
    if (!parsed.success) {
      return staffJson(
        { ok: false, code: "VALIDATION_ERROR", message: "Invalid update payload." },
        400
      );
    }

    const db = createServiceRoleClient();
    const { error } = await db
      .from("knowledge_sources")
      .update({ approval_status: parsed.data.approvalStatus })
      .eq("clinic_id", auth.ctx.clinicId)
      .eq("id", parsed.data.sourceId);

    if (error) throw error;
    return staffJson({ ok: true });
  } catch (err) {
    console.error("[PATCH /api/knowledge/upload] error:", err);
    return staffJson(
      { ok: false, code: "INTERNAL_ERROR", message: "Unable to update source." },
      500
    );
  }
}

export async function DELETE(request: NextRequest) {
  const auth = await requireStaffApiContext({ roles: ["admin", "manager"] });
  if (!auth.ok) return auth.response;

  const sourceId = request.nextUrl.searchParams.get("sourceId");
  if (!sourceId) {
    return staffJson(
      { ok: false, code: "VALIDATION_ERROR", message: "Missing sourceId." },
      400
    );
  }

  try {
    const db = createServiceRoleClient();
    const { data: src } = await db
      .from("knowledge_sources")
      .select("id, storage_bucket, storage_path")
      .eq("clinic_id", auth.ctx.clinicId)
      .eq("id", sourceId)
      .maybeSingle();

    if (!src) {
      return staffJson(
        { ok: false, code: "NOT_FOUND", message: "Source not found." },
        404
      );
    }

    if (src.storage_path) {
      await db.storage
        .from(src.storage_bucket || KNOWLEDGE_STORAGE_BUCKET)
        .remove([src.storage_path])
        .catch(() => null);
    }

    const { error } = await db
      .from("knowledge_sources")
      .delete()
      .eq("clinic_id", auth.ctx.clinicId)
      .eq("id", sourceId);

    if (error) throw error;
    return staffJson({ ok: true });
  } catch (err) {
    console.error("[DELETE /api/knowledge/upload] error:", err);
    return staffJson(
      { ok: false, code: "INTERNAL_ERROR", message: "Unable to delete source." },
      500
    );
  }
}
