"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { BookOpen, ExternalLink, FileText, RefreshCw, Search, Trash2, Upload } from "lucide-react";
import { formatClinicDateTime } from "./StaffBadges";

export interface KnowledgeSourceRow {
  id: string;
  source_key: string;
  locale: string;
  title: string;
  source_url: string;
  source_type: string;
  category: string;
  revision: string;
  approval_status: "approved" | "disabled";
  storage_path: string | null;
  mime_type: string | null;
  file_size_bytes: number | null;
  updated_at: string;
  chunkCount: number;
  downloadUrl: string | null;
}

interface RetrievalMatch {
  chunkId: string;
  title: string;
  heading: string;
  content: string;
  sourceUrl: string;
  similarity: number;
  score: number;
}

const INPUT_CLS =
  "h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-2xs transition focus:border-[#135D47] focus:outline-none focus:ring-2 focus:ring-[#135D47]/15";

const LABEL_CLS =
  "block text-xs font-semibold uppercase tracking-wide text-slate-600 mb-1.5";

export default function StaffKnowledgeClient({
  initialSources,
  timezone,
  canEdit,
  embeddingConfigured,
}: {
  initialSources: KnowledgeSourceRow[];
  timezone: string;
  canEdit: boolean;
  embeddingConfigured: boolean;
}) {
  const router = useRouter();
  const [sources, setSources] = useState(initialSources);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("policies");
  const [locale, setLocale] = useState<"en" | "es" | "pt">("en");
  const [sourceUrl, setSourceUrl] = useState("/services");
  const [rawText, setRawText] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [syncingSanity, setSyncingSanity] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [testQuery, setTestQuery] = useState("");
  const [testingQuery, setTestingQuery] = useState(false);
  const [testMatches, setTestMatches] = useState<RetrievalMatch[]>([]);

  async function refreshList() {
    const res = await fetch("/api/knowledge/upload");
    const data = await res.json();
    if (data.ok) {
      setSources(data.sources);
    }
    router.refresh();
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("category", category);
      formData.append("locale", locale);
      formData.append("sourceUrl", sourceUrl);
      if (rawText.trim()) formData.append("rawText", rawText.trim());
      if (file) formData.append("file", file);

      const res = await fetch("/api/knowledge/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.message ?? "Upload failed.");
        return;
      }
      setStatusMsg(
        `Stored in Supabase Storage and indexed ${data.result.chunkCount} vector chunk(s) into pgvector.`
      );
      setTitle("");
      setRawText("");
      setFile(null);
      await refreshList();
    } finally {
      setUploading(false);
    }
  }

  async function handleSyncSanity() {
    setErrorMsg(null);
    setStatusMsg(null);
    setSyncingSanity(true);
    try {
      const res = await fetch("/api/jobs/knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sync_sanity" }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.message ?? "Sanity sync failed.");
        return;
      }
      setStatusMsg(
        data.skipped
          ? "Sanity CMS is not configured."
          : `Synced ${data.syncedSources} Sanity source(s) (${data.totalChunks} chunks).`
      );
      await refreshList();
    } finally {
      setSyncingSanity(false);
    }
  }

  async function toggleApproval(src: KnowledgeSourceRow) {
    const nextStatus = src.approval_status === "approved" ? "disabled" : "approved";
    const res = await fetch("/api/knowledge/upload", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sourceId: src.id, approvalStatus: nextStatus }),
    });
    if (res.ok) {
      await refreshList();
    }
  }

  async function deleteSource(sourceId: string) {
    const res = await fetch(
      `/api/knowledge/upload?sourceId=${encodeURIComponent(sourceId)}`,
      { method: "DELETE" }
    );
    if (res.ok) {
      setStatusMsg("Knowledge source and Storage object removed.");
      await refreshList();
    }
  }

  async function handleTestRag(e: React.FormEvent) {
    e.preventDefault();
    if (!testQuery.trim()) return;
    setTestingQuery(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/jobs/knowledge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "test_query",
          query: testQuery.trim(),
          locale,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setErrorMsg(data.message ?? "Retrieval test failed.");
        return;
      }
      setTestMatches(data.chunks ?? []);
    } finally {
      setTestingQuery(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            AI Agent Knowledge Base
          </h1>
          <p className="text-sm text-slate-600 mt-0.5">
            Upload PDFs, images, or clinic policies into Supabase Storage and pgvector RAG embeddings.
          </p>
        </div>

        {canEdit && (
          <button
            type="button"
            disabled={syncingSanity}
            onClick={handleSyncSanity}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 shadow-2xs hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${syncingSanity ? "animate-spin" : ""}`} />
            <span>{syncingSanity ? "Syncing Sanity..." : "Sync Sanity CMS"}</span>
          </button>
        )}
      </div>

      {!embeddingConfigured && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
          Set <code>OPENAI_API_KEY</code> or <code>GOOGLE_GENERATIVE_AI_API_KEY</code> to generate vector(1536) embeddings for uploads and RAG retrieval.
        </div>
      )}

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-800">
          {errorMsg}
        </div>
      )}
      {statusMsg && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          {statusMsg}
        </div>
      )}

      {/* Upload Form */}
      {canEdit && (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-5">
          <div className="flex items-center gap-2.5">
            <Upload className="h-5 w-5 text-[#0F4C3A]" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Upload Document, Image, or Text Content
              </h2>
              <p className="text-xs text-slate-600">
                Files are stored in private Supabase Storage, parsed to Markdown, chunked, and embedded into pgvector.
              </p>
            </div>
          </div>

          <form onSubmit={handleUpload} className="space-y-4">
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className={LABEL_CLS}>Document Title</label>
                <input
                  type="text"
                  required={!file}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., CareCredit & Cherry Financing Guide"
                  className={INPUT_CLS}
                />
              </div>

              <div>
                <label className={LABEL_CLS}>Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={INPUT_CLS}
                >
                  <option value="policies">Clinic Policies</option>
                  <option value="services">Services &amp; Treatments</option>
                  <option value="insurance">Insurance &amp; Financing</option>
                  <option value="pre_post_op">Pre / Post-Op Care</option>
                  <option value="faq">FAQs</option>
                  <option value="general">General</option>
                </select>
              </div>

              <div>
                <label className={LABEL_CLS}>Language</label>
                <select
                  value={locale}
                  onChange={(e) => setLocale(e.target.value as "en" | "es" | "pt")}
                  className={INPUT_CLS}
                >
                  <option value="en">English (en)</option>
                  <option value="es">Spanish (es)</option>
                  <option value="pt">Portuguese (pt)</option>
                </select>
              </div>

              <div>
                <label className={LABEL_CLS}>Citation Page URL</label>
                <input
                  type="text"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="/services/cosmetic"
                  className={INPUT_CLS}
                />
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-4">
              <div>
                <label className={LABEL_CLS}>
                  Upload PDF, Image (PNG/JPG/WebP), or Text/Markdown (max 15 MB)
                </label>
                <input
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="block w-full rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-4 py-3 text-xs text-slate-700 file:mr-4 file:rounded-lg file:border-0 file:bg-[#0F4C3A] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[#135D47]"
                />
              </div>

              <div>
                <label className={LABEL_CLS}>Or Paste Text / Markdown Directly</label>
                <textarea
                  rows={3}
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                  placeholder="Paste approved FAQs, pre-visit instructions, or pricing policies..."
                  className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#135D47] focus:outline-none focus:ring-2 focus:ring-[#135D47]/15"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={uploading}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#0F4C3A] px-5 text-sm font-semibold text-white shadow-xs hover:bg-[#135D47] disabled:opacity-50 cursor-pointer"
              >
                <Upload className="h-4 w-4" />
                <span>{uploading ? "Extracting & Embedding..." : "Store & Index Knowledge"}</span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* RAG Retrieval Tester */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-2xs space-y-4">
        <div className="flex items-center gap-2">
          <Search className="h-4 w-4 text-[#0F4C3A]" />
          <h2 className="text-base font-bold text-slate-900">Test RAG Retrieval</h2>
        </div>

        <form onSubmit={handleTestRag} className="flex flex-wrap gap-3">
          <input
            type="text"
            value={testQuery}
            onChange={(e) => setTestQuery(e.target.value)}
            placeholder="Ask a clinic question to inspect matched pgvector chunks..."
            className={`${INPUT_CLS} flex-1 min-w-[240px]`}
          />
          <button
            type="submit"
            disabled={testingQuery}
            className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
          >
            {testingQuery ? "Searching..." : "Run Hybrid Search"}
          </button>
        </form>

        {testMatches.length > 0 && (
          <div className="space-y-2.5 pt-2">
            {testMatches.map((m) => (
              <div
                key={m.chunkId}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">
                    {m.title} &middot; {m.heading}
                  </span>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-emerald-800">
                    score {m.score.toFixed(3)} (sim {m.similarity.toFixed(2)})
                  </span>
                </div>
                <p className="text-slate-700 leading-relaxed">{m.content}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Indexed Sources List */}
      <section className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs overflow-hidden">
        <div className="border-b border-slate-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[#0F4C3A]" />
            <h2 className="text-base font-bold text-slate-900">
              Active Knowledge Sources ({sources.length})
            </h2>
          </div>
        </div>

        {sources.length === 0 ? (
          <p className="px-6 py-10 text-center text-sm text-slate-500">
            No knowledge documents indexed yet. Upload a PDF, image, text snippet, or sync Sanity CMS above.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {sources.map((src) => (
              <div
                key={src.id}
                className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 hover:bg-slate-50/70"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <FileText className="h-4 w-4 text-slate-400 shrink-0" />
                    <span className="font-bold text-sm text-slate-900">{src.title}</span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold uppercase text-slate-700">
                      {src.source_type}
                    </span>
                    <span className="rounded-md bg-cyan-50 px-2 py-0.5 text-[11px] font-semibold text-cyan-800">
                      {src.category} &middot; {src.locale}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        src.approval_status === "approved"
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                          : "bg-amber-50 text-amber-800 border border-amber-200"
                      }`}
                    >
                      {src.approval_status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 tabular-nums">
                    {src.chunkCount} vector chunk(s) &middot; Updated{" "}
                    {formatClinicDateTime(src.updated_at, timezone)}
                    {src.file_size_bytes
                      ? ` · ${Math.max(1, Math.round(src.file_size_bytes / 1024))} KB`
                      : ""}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {src.downloadUrl && (
                    <a
                      href={src.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <span>View File</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {canEdit && (
                    <>
                      <button
                        type="button"
                        onClick={() => toggleApproval(src)}
                        className="h-8 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50 cursor-pointer"
                      >
                        {src.approval_status === "approved" ? "Disable" : "Approve"}
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSource(src.id)}
                        aria-label={`Delete ${src.title}`}
                        className="h-8 w-8 rounded-lg border border-rose-200 bg-rose-50 flex items-center justify-center text-rose-700 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
