import { redirect } from "next/navigation";
import StaffKnowledgeClient, {
  type KnowledgeSourceRow,
} from "@/components/staff/StaffKnowledgeClient";
import { isEmbeddingConfigured } from "@/lib/server/ai/embeddings";
import { getStaffSessionContext } from "@/lib/server/staff/auth";
import { createServiceRoleClient } from "@/lib/server/supabase/server";

export default async function StaffKnowledgePage() {
  const session = await getStaffSessionContext();
  if (!session) redirect("/staff/login");

  const db = createServiceRoleClient();
  const [sourcesRes, chunksRes] = await Promise.all([
    db
      .from("knowledge_sources")
      .select(
        "id, source_key, locale, title, source_url, source_type, category, revision, approval_status, storage_bucket, storage_path, mime_type, file_size_bytes, updated_at"
      )
      .eq("clinic_id", session.ctx.clinicId)
      .eq("is_active", true)
      .order("updated_at", { ascending: false })
      .limit(100),
    db
      .from("knowledge_chunks")
      .select("source_id")
      .eq("clinic_id", session.ctx.clinicId)
      .eq("is_active", true),
  ]);

  const chunkCounts = new Map<string, number>();
  for (const c of chunksRes.data ?? []) {
    chunkCounts.set(c.source_id, (chunkCounts.get(c.source_id) ?? 0) + 1);
  }

  const sources: KnowledgeSourceRow[] = await Promise.all(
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

  return (
    <StaffKnowledgeClient
      initialSources={sources}
      timezone={session.ctx.timezone}
      canEdit={session.ctx.role === "admin" || session.ctx.role === "manager"}
      embeddingConfigured={isEmbeddingConfigured()}
    />
  );
}
