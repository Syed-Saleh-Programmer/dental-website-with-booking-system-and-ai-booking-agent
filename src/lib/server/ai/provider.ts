import "server-only";
import { google } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import { createOpenAI, openai } from "@ai-sdk/openai";
import type { LanguageModel } from "ai";

export interface ResolvedModelCandidate {
  label: string;
  model: LanguageModel;
}

/**
 * Builds ordered LanguageModel candidates using Vercel AI SDK adapters:
 * Groq primary + OpenRouter fallback for `openai/gpt-oss-120b`, plus optional
 * Gemini 2.5 Flash / OpenAI GPT-4o-mini when those keys are configured.
 */
export function resolveChatModelCandidates(): ResolvedModelCandidate[] {
  const candidates: ResolvedModelCandidate[] = [];
  const primaryModelId = process.env.AI_PRIMARY_MODEL || "openai/gpt-oss-120b";

  if (process.env.GROQ_API_KEY) {
    const groq = createGroq({ apiKey: process.env.GROQ_API_KEY });
    candidates.push({
      label: `groq:${primaryModelId}`,
      model: groq(primaryModelId),
    });
  }

  if (process.env.OPENROUTER_API_KEY) {
    const openrouter = createOpenAI({
      baseURL: "https://openrouter.ai/api/v1",
      apiKey: process.env.OPENROUTER_API_KEY,
    });
    candidates.push({
      label: `openrouter:${primaryModelId}`,
      model: openrouter.chat(primaryModelId),
    });
  }

  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    candidates.push({
      label: "google:gemini-2.5-flash",
      model: google("gemini-2.5-flash"),
    });
  }

  if (process.env.OPENAI_API_KEY) {
    candidates.push({
      label: "openai:gpt-4o-mini",
      model: openai("gpt-4o-mini"),
    });
  }

  return candidates;
}
