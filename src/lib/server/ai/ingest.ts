import "server-only";
import { createHash } from "node:crypto";
import { google } from "@ai-sdk/google";
import type { SupabaseClient } from "@supabase/supabase-js";
import { generateText } from "ai";
import { isSanityConfigured } from "@/sanity/env";
import { client as sanityClient } from "@/sanity/lib/client";
import {
  FAQS_QUERY,
  PRACTICE_SETTINGS_QUERY,
  SERVICE_PAGES_QUERY,
  TEAM_MEMBERS_QUERY,
  TESTIMONIALS_QUERY,
} from "@/sanity/lib/queries";
import { embedPassageBatch } from "./embeddings";

export const KNOWLEDGE_STORAGE_BUCKET = "clinic-knowledge-files";

export type KnowledgeSourceType = "pdf" | "image" | "text" | "sanity";
export type KnowledgeCategory =
  | "faq"
  | "services"
  | "policies"
  | "insurance"
  | "pre_post_op"
  | "general";

export interface KnowledgeChunkDraft {
  heading: string;
  content: string;
  chunkIndex: number;
}

/**
 * Splits Markdown into heading-aware chunks (~1,000 chars with ~200-char overlap)
 * while preserving table rows and section context.
 */
export function chunkMarkdownByHeading(
  markdown: string,
  maxChars = 1000,
  overlapChars = 200
): KnowledgeChunkDraft[] {
  const normalized = markdown.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  const sections: Array<{ heading: string; body: string }> = [];
  let currentHeading = "Overview";
  let currentLines: string[] = [];

  for (const line of normalized.split("\n")) {
    const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      const body = currentLines.join("\n").trim();
      if (body) {
        sections.push({ heading: currentHeading, body });
      }
      currentHeading = headingMatch[1].trim();
      currentLines = [];
    } else {
      currentLines.push(line);
    }
  }
  const trailing = currentLines.join("\n").trim();
  if (trailing) {
    sections.push({ heading: currentHeading, body: trailing });
  }

  const chunks: KnowledgeChunkDraft[] = [];
  let idx = 0;

  for (const section of sections) {
    const body = section.body;
    if (body.length <= maxChars) {
      chunks.push({ heading: section.heading, content: body, chunkIndex: idx++ });
      continue;
    }

    let start = 0;
    while (start < body.length) {
      let end = Math.min(start + maxChars, body.length);
      if (end < body.length) {
        const breakAt = body.lastIndexOf("\n", end);
        if (breakAt > start + Math.floor(maxChars * 0.5)) {
          end = breakAt;
        }
      }
      const slice = body.slice(start, end).trim();
      if (slice) {
        chunks.push({
          heading: section.heading,
          content: slice,
          chunkIndex: idx++,
        });
      }
      if (end >= body.length) break;
      start = Math.max(0, end - overlapChars);
    }
  }

  return chunks;
}

function sanitizeStorageFilename(filename: string): string {
  return filename
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80) || "document";
}

function detectSourceType(mimeType: string): KnowledgeSourceType {
  if (mimeType === "application/pdf") return "pdf";
  if (mimeType.startsWith("image/")) return "image";
  return "text";
}

/**
 * Extracts structured Markdown from PDFs, images, or plain text files.
 * Uses Gemini 2.5 Flash multimodal input for PDFs/images when configured.
 */
export async function extractMarkdownFromFile(params: {
  buffer: Buffer;
  mimeType: string;
  filename: string;
}): Promise<string> {
  const { buffer, mimeType, filename } = params;

  if (
    mimeType === "text/plain" ||
    mimeType === "text/markdown" ||
    filename.endsWith(".md") ||
    filename.endsWith(".txt")
  ) {
    return buffer.toString("utf8").trim();
  }

  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    throw new Error(
      "GOOGLE_GENERATIVE_AI_API_KEY is required to extract text from PDFs and images."
    );
  }

  const promptText = [
    `Extract all factual clinic information from this ${
      mimeType === "application/pdf" ? "PDF document" : "image"
    } (${filename}) into clean, structured Markdown.`,
    `Preserve headings, bullet points, pricing/fee tables, insurance lists, pre/post-op instructions, and contact details verbatim.`,
    `Do not invent missing values or summarize away specific numbers.`,
  ].join(" ");

  const { text } = await generateText({
    model: google("gemini-2.5-flash"),
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: promptText },
          {
            type: "file",
            data: buffer,
            mediaType: mimeType,
          },
        ],
      },
    ],
  });

  const cleaned = text.trim();
  if (!cleaned) {
    throw new Error("No extractable text found in uploaded document.");
  }
  return cleaned;
}

async function persistSourceAndChunks(
  db: SupabaseClient,
  params: {
    clinicId: string;
    sourceKey: string;
    locale: "en" | "es" | "pt";
    title: string;
    sourceUrl: string;
    sourceType: KnowledgeSourceType;
    category: KnowledgeCategory;
    markdown: string;
    storageBucket?: string | null;
    storagePath?: string | null;
    mimeType?: string | null;
    fileSizeBytes?: number | null;
    uploadedByUserId?: string | null;
  }
): Promise<{ sourceId: string; chunkCount: number; skippedUnchanged: boolean }> {
  const checksum = createHash("sha256")
    .update(`${params.title}\n${params.markdown}`)
    .digest("hex");

  const { data: existingActive } = await db
    .from("knowledge_sources")
    .select("id, checksum")
    .eq("clinic_id", params.clinicId)
    .eq("source_key", params.sourceKey)
    .eq("locale", params.locale)
    .eq("is_active", true)
    .maybeSingle();

  if (existingActive && existingActive.checksum === checksum) {
    return { sourceId: existingActive.id, chunkCount: 0, skippedUnchanged: true };
  }

  const chunks = chunkMarkdownByHeading(params.markdown);
  if (chunks.length === 0) {
    throw new Error("Document produced 0 text chunks.");
  }

  const embeddings = await embedPassageBatch(
    chunks.map((c) => `${params.title} — ${c.heading}\n${c.content}`)
  );

  const revision = `rev-${Date.now()}-${checksum.slice(0, 8)}`;

  const { data: createdSource, error: srcErr } = await db
    .from("knowledge_sources")
    .insert({
      clinic_id: params.clinicId,
      source_key: params.sourceKey,
      locale: params.locale,
      title: params.title,
      source_url: params.sourceUrl,
      revision,
      checksum,
      approval_status: "approved",
      is_active: true,
      source_type: params.sourceType,
      category: params.category,
      storage_bucket: params.storageBucket ?? null,
      storage_path: params.storagePath ?? null,
      mime_type: params.mimeType ?? null,
      file_size_bytes: params.fileSizeBytes ?? null,
      extracted_markdown: params.markdown,
      uploaded_by_user_id: params.uploadedByUserId ?? null,
    })
    .select("id")
    .single();

  if (srcErr || !createdSource) {
    throw srcErr ?? new Error("Failed to insert knowledge source.");
  }

  const chunkRows = chunks.map((chunk, i) => ({
    clinic_id: params.clinicId,
    source_id: createdSource.id,
    locale: params.locale,
    heading: chunk.heading,
    chunk_index: chunk.chunkIndex,
    content: chunk.content,
    embedding: JSON.stringify(embeddings[i]),
    is_active: true,
  }));

  const { error: chunkErr } = await db
    .from("knowledge_chunks")
    .insert(chunkRows);

  if (chunkErr) {
    await db.from("knowledge_sources").delete().eq("id", createdSource.id);
    throw chunkErr;
  }

  // Deactivate prior revisions atomically after the new revision is ready
  await db
    .from("knowledge_sources")
    .update({ is_active: false })
    .eq("clinic_id", params.clinicId)
    .eq("source_key", params.sourceKey)
    .eq("locale", params.locale)
    .neq("id", createdSource.id);

  await db
    .from("knowledge_chunks")
    .update({ is_active: false })
    .eq("clinic_id", params.clinicId)
    .neq("source_id", createdSource.id)
    .in(
      "source_id",
      (
        await db
          .from("knowledge_sources")
          .select("id")
          .eq("clinic_id", params.clinicId)
          .eq("source_key", params.sourceKey)
          .eq("locale", params.locale)
          .neq("id", createdSource.id)
      ).data?.map((r) => r.id) ?? []
    );

  return {
    sourceId: createdSource.id,
    chunkCount: chunkRows.length,
    skippedUnchanged: false,
  };
}

/**
 * Stores an uploaded PDF, image, or text file in Supabase Storage, extracts
 * structured Markdown, chunks it, generates pgvector embeddings, and activates it.
 */
export async function ingestUploadedKnowledgeFile(
  db: SupabaseClient,
  params: {
    clinicId: string;
    title: string;
    category: KnowledgeCategory;
    locale: "en" | "es" | "pt";
    sourceUrl?: string;
    uploadedByUserId: string;
    file?: { buffer: Buffer; mimeType: string; filename: string };
    rawText?: string;
  }
): Promise<{
  sourceId: string;
  sourceKey: string;
  storagePath: string | null;
  chunkCount: number;
  skippedUnchanged: boolean;
}> {
  const safeSlug = sanitizeStorageFilename(params.title).replace(/\.[^.]+$/, "");
  const sourceKey = `upload:${safeSlug}:${Date.now().toString(36)}`;

  let storagePath: string | null = null;
  let mimeType = "text/markdown";
  let fileSizeBytes = params.rawText ? Buffer.byteLength(params.rawText, "utf8") : 0;
  let sourceType: KnowledgeSourceType = "text";
  let markdown = params.rawText?.trim() ?? "";

  if (params.file) {
    const { buffer, mimeType: fileMime, filename } = params.file;
    mimeType = fileMime;
    fileSizeBytes = buffer.byteLength;
    sourceType = detectSourceType(fileMime);

    const safeFile = sanitizeStorageFilename(filename);
    storagePath = `${params.clinicId}/${Date.now()}-${safeFile}`;

    const { error: uploadErr } = await db.storage
      .from(KNOWLEDGE_STORAGE_BUCKET)
      .upload(storagePath, buffer, {
        contentType: fileMime,
        upsert: false,
      });

    if (uploadErr) {
      throw new Error(`Storage upload failed: ${uploadErr.message}`);
    }

    markdown = await extractMarkdownFromFile({
      buffer,
      mimeType: fileMime,
      filename,
    });
  } else if (markdown) {
    const textBuf = Buffer.from(markdown, "utf8");
    storagePath = `${params.clinicId}/${Date.now()}-${safeSlug}.md`;
    await db.storage
      .from(KNOWLEDGE_STORAGE_BUCKET)
      .upload(storagePath, textBuf, {
        contentType: "text/markdown",
        upsert: false,
      })
      .catch(() => null);
  }

  if (!markdown) {
    throw new Error("Provide a file or non-empty text content to ingest.");
  }

  const persisted = await persistSourceAndChunks(db, {
    clinicId: params.clinicId,
    sourceKey,
    locale: params.locale,
    title: params.title,
    sourceUrl: params.sourceUrl || "/services",
    sourceType,
    category: params.category,
    markdown,
    storageBucket: storagePath ? KNOWLEDGE_STORAGE_BUCKET : null,
    storagePath,
    mimeType,
    fileSizeBytes,
    uploadedByUserId: params.uploadedByUserId,
  });

  return {
    ...persisted,
    sourceKey,
    storagePath,
  };
}

/**
 * Syncs approved public Sanity CMS content (practice settings, services, FAQs,
 * team, and testimonials) into the RAG knowledge corpus.
 */
export async function syncSanityKnowledgeToRag(
  db: SupabaseClient,
  clinicId: string
): Promise<{ syncedSources: number; totalChunks: number; skipped: boolean }> {
  if (!isSanityConfigured) {
    return { syncedSources: 0, totalChunks: 0, skipped: true };
  }

  const [settings, services, faqs, team, testimonials] = await Promise.all([
    sanityClient.fetch(PRACTICE_SETTINGS_QUERY),
    sanityClient.fetch(SERVICE_PAGES_QUERY, { locale: "en" }),
    sanityClient.fetch(FAQS_QUERY, { locale: "en" }),
    sanityClient.fetch(TEAM_MEMBERS_QUERY),
    sanityClient.fetch(TESTIMONIALS_QUERY),
  ]);

  let syncedSources = 0;
  let totalChunks = 0;

  if (settings) {
    const hoursLines = (settings.publicHours ?? [])
      .map((h) => `- ${h.label}: ${h.hours}`)
      .join("\n");
    const md = [
      `# ${settings.practiceName || "Culver City Family Dental Center"}`,
      `Phone: ${settings.phone || "(310) 642-5999"}`,
      `Address: ${settings.address || "5859 Uplander Way, Culver City, CA 90230"}`,
      `Languages: ${(settings.languages ?? []).join(", ")}`,
      hoursLines ? `## Public Hours\n${hoursLines}` : "",
      settings.seoDescription || "",
    ]
      .filter(Boolean)
      .join("\n\n");

    const res = await persistSourceAndChunks(db, {
      clinicId,
      sourceKey: "sanity:practiceSettings",
      locale: "en",
      title: "Practice Details & Office Hours",
      sourceUrl: "/contact",
      sourceType: "sanity",
      category: "policies",
      markdown: md,
    });
    if (!res.skippedUnchanged) {
      syncedSources += 1;
      totalChunks += res.chunkCount;
    }
  }

  for (const svc of services ?? []) {
    const md = [
      `# ${svc.title || "Dental Service"}`,
      svc.summary || "",
      svc.seoDescription || "",
      svc.bookingServiceKey ? `Booking key: ${svc.bookingServiceKey}` : "",
    ]
      .filter(Boolean)
      .join("\n\n");

    if (!md.trim()) continue;
    const slug = svc.slug?.current || svc._id;
    const res = await persistSourceAndChunks(db, {
      clinicId,
      sourceKey: `sanity:servicePage:${slug}`,
      locale: (svc.locale as "en" | "es" | "pt") || "en",
      title: svc.title || "Clinic Service",
      sourceUrl: svc.slug?.current ? `/services/${svc.slug.current}` : "/services",
      sourceType: "sanity",
      category: "services",
      markdown: md,
    });
    if (!res.skippedUnchanged) {
      syncedSources += 1;
      totalChunks += res.chunkCount;
    }
  }

  if ((faqs ?? []).length > 0) {
    const faqMd = (faqs ?? [])
      .map((f) => `## ${f.question}\n${f.answer}`)
      .join("\n\n");
    const res = await persistSourceAndChunks(db, {
      clinicId,
      sourceKey: "sanity:faqs",
      locale: "en",
      title: "Frequently Asked Questions",
      sourceUrl: "/contact",
      sourceType: "sanity",
      category: "faq",
      markdown: faqMd,
    });
    if (!res.skippedUnchanged) {
      syncedSources += 1;
      totalChunks += res.chunkCount;
    }
  }

  if ((team ?? []).length > 0) {
    const teamMd = (team ?? [])
      .map(
        (m) =>
          `## ${m.name}${m.credentials ? `, ${m.credentials}` : ""}\n${m.bio || ""}\nLanguages: ${(m.languages ?? []).join(", ")}`
      )
      .join("\n\n");
    const res = await persistSourceAndChunks(db, {
      clinicId,
      sourceKey: "sanity:team",
      locale: "en",
      title: "Doctor & Clinical Team",
      sourceUrl: "/about",
      sourceType: "sanity",
      category: "general",
      markdown: teamMd,
    });
    if (!res.skippedUnchanged) {
      syncedSources += 1;
      totalChunks += res.chunkCount;
    }
  }

  if ((testimonials ?? []).length > 0) {
    const reviewMd = (testimonials ?? [])
      .slice(0, 12)
      .map((t) => `- **${t.patientLabel || "Patient"}** (${t.serviceCategory || "Dental Care"}): "${t.quote}"`)
      .join("\n");
    const res = await persistSourceAndChunks(db, {
      clinicId,
      sourceKey: "sanity:testimonials",
      locale: "en",
      title: "Patient Testimonials & Reviews",
      sourceUrl: "/about",
      sourceType: "sanity",
      category: "general",
      markdown: `# Verified Patient Feedback\n\n${reviewMd}`,
    });
    if (!res.skippedUnchanged) {
      syncedSources += 1;
      totalChunks += res.chunkCount;
    }
  }

  return { syncedSources, totalChunks, skipped: false };
}
