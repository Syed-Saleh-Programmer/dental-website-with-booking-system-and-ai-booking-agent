import "server-only";
import { google } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import { embed, embedMany } from "ai";

export const RAG_EMBEDDING_DIMENSIONS = 1536;

export type EmbeddingVendor = "openai" | "google";

function resolveEmbeddingConfig(): {
  vendor: EmbeddingVendor;
  model: Parameters<typeof embed>[0]["model"];
  providerOptions?: Parameters<typeof embed>[0]["providerOptions"];
} {
  const preferred = (process.env.AI_EMBEDDING_PROVIDER || "").toLowerCase();

  if (preferred === "google" && process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return {
      vendor: "google",
      model: google.embedding("gemini-embedding-001"),
      providerOptions: {
        google: { outputDimensionality: RAG_EMBEDDING_DIMENSIONS },
      },
    };
  }

  if (process.env.OPENAI_API_KEY) {
    return {
      vendor: "openai",
      model: openai.embedding("text-embedding-3-small"),
    };
  }

  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return {
      vendor: "google",
      model: google.embedding("gemini-embedding-001"),
      providerOptions: {
        google: { outputDimensionality: RAG_EMBEDDING_DIMENSIONS },
      },
    };
  }

  throw new Error(
    "No embedding provider configured. Set OPENAI_API_KEY or GOOGLE_GENERATIVE_AI_API_KEY."
  );
}

export function isEmbeddingConfigured(): boolean {
  return Boolean(
    process.env.OPENAI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY
  );
}

export async function embedQueryText(text: string): Promise<number[]> {
  const cfg = resolveEmbeddingConfig();
  const { embedding } = await embed({
    model: cfg.model,
    value: text.trim(),
    providerOptions: cfg.providerOptions,
  });
  return embedding;
}

export async function embedPassageBatch(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const cfg = resolveEmbeddingConfig();
  const { embeddings } = await embedMany({
    model: cfg.model,
    values: texts.map((t) => t.trim()),
    providerOptions: cfg.providerOptions,
  });
  return embeddings;
}
