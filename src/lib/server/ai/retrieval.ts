import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { embedQueryText, isEmbeddingConfigured } from "./embeddings";

export interface RetrievedKnowledgeChunk {
  chunkId: string;
  sourceId: string;
  sourceKey: string;
  locale: string;
  category: string;
  title: string;
  sourceUrl: string;
  heading: string;
  content: string;
  similarity: number;
  keywordRank: number;
  score: number;
}

/**
 * Runs hybrid pgvector cosine + Postgres FTS search scoped by clinic and locale
 * over approved, active knowledge chunks.
 */
export async function retrieveClinicKnowledge(
  db: SupabaseClient,
  params: {
    clinicId: string;
    locale: "en" | "es" | "pt";
    query: string;
    matchCount?: number;
    minSimilarity?: number;
  }
): Promise<{ configured: boolean; chunks: RetrievedKnowledgeChunk[] }> {
  if (!isEmbeddingConfigured()) {
    return { configured: false, chunks: [] };
  }

  const queryText = params.query.trim();
  if (!queryText) {
    return { configured: true, chunks: [] };
  }

  const embedding = await embedQueryText(queryText);

  const { data, error } = await db.rpc("match_clinic_knowledge", {
    p_clinic_id: params.clinicId,
    p_locale: params.locale,
    p_query_text: queryText,
    p_query_embedding: JSON.stringify(embedding),
    p_match_count: params.matchCount ?? 5,
    p_min_similarity: params.minSimilarity ?? 0.2,
  });

  if (error) {
    throw error;
  }

  const chunks: RetrievedKnowledgeChunk[] = (data ?? []).map(
    (row: Record<string, unknown>) => ({
      chunkId: String(row.chunk_id),
      sourceId: String(row.source_id),
      sourceKey: String(row.source_key),
      locale: String(row.locale),
      category: String(row.category),
      title: String(row.title),
      sourceUrl: String(row.source_url),
      heading: String(row.heading ?? ""),
      content: String(row.content),
      similarity: Number(row.similarity ?? 0),
      keywordRank: Number(row.keyword_rank ?? 0),
      score: Number(row.score ?? 0),
    })
  );

  return { configured: true, chunks };
}
