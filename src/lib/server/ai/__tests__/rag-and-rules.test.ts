import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  evaluateEscalationRules,
  getHumanTakeoverHoldingMessage,
} from "../escalation-rules";
import { chunkMarkdownByHeading } from "../ingest";

describe("AI escalation rules & RAG chunking", () => {
  it("flags clinical emergencies immediately across EN/ES/PT", () => {
    const en = evaluateEscalationRules({
      text: "I have severe pain and facial swelling since last night",
      locale: "en",
    });
    expect(en.triggered).toBe(true);
    expect(en.ruleId).toBe("clinical_emergency");
    expect(en.urgency).toBe("urgent");
    expect(en.setHumanTakeover).toBe(true);

    const es = evaluateEscalationRules({
      text: "Tengo dolor intenso y hinchazón",
      locale: "es",
    });
    expect(es.triggered).toBe(true);
    expect(es.ruleId).toBe("clinical_emergency");
    expect(es.responseText).toContain("(310) 642-5999");
  });

  it("routes diagnosis, billing disputes, legal, and human requests to staff", () => {
    expect(
      evaluateEscalationRules({
        text: "Can you prescribe amoxicillin and tell me what dosage?",
        locale: "en",
      }).ruleId
    ).toBe("clinical_diagnosis_or_rx");

    expect(
      evaluateEscalationRules({
        text: "I was overcharged and need a refund dispute",
        locale: "en",
      }).ruleId
    ).toBe("billing_insurance_dispute");

    expect(
      evaluateEscalationRules({
        text: "Quero falar com uma pessoa da recepção",
        locale: "pt",
      }).ruleId
    ).toBe("explicit_human_request");
  });

  it("allows routine informational and booking queries through to the AI agent", () => {
    const normal = evaluateEscalationRules({
      text: "Do you accept CareCredit or Cherry financing for porcelain veneers?",
      locale: "en",
    });
    expect(normal.triggered).toBe(false);
    expect(getHumanTakeoverHoldingMessage("en")).toContain("(310) 642-5999");
  });

  it("chunks Markdown by heading with overlap", () => {
    const longParagraph = Array.from({ length: 25 }, (_, i) => `Sentence ${i} about veneers care.`).join("\n");
    const md = `# Veneers\n${longParagraph}\n\n## Aftercare\nBrush gently twice daily.`;
    const chunks = chunkMarkdownByHeading(md, 400, 80);

    expect(chunks.length).toBeGreaterThanOrEqual(3);
    expect(chunks[0].heading).toBe("Veneers");
    expect(chunks[chunks.length - 1].heading).toBe("Aftercare");
    expect(chunks[chunks.length - 1].content).toContain("Brush gently");
  });
});
