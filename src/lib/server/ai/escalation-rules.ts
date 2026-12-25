export type EscalationRuleId =
  | "clinical_emergency"
  | "clinical_diagnosis_or_rx"
  | "billing_insurance_dispute"
  | "complaint_or_legal"
  | "explicit_human_request";

export interface EscalationMatch {
  triggered: boolean;
  ruleId?: EscalationRuleId;
  urgency?: "normal" | "urgent";
  setHumanTakeover?: boolean;
  responseText?: string;
}

interface RuleDefinition {
  id: EscalationRuleId;
  urgency: "normal" | "urgent";
  setHumanTakeover: boolean;
  patterns: RegExp[];
  responses: Record<"en" | "es" | "pt", string>;
}

const RULES: RuleDefinition[] = [
  {
    id: "clinical_emergency",
    urgency: "urgent",
    setHumanTakeover: true,
    patterns: [
      /\b(severe pain|unbearable pain|facial swelling|jaw swelling|swollen face|heavy bleeding|won'?t stop bleeding|knocked out tooth|avulsed|dental trauma|broken jaw|trouble breathing|difficulty swallowing|high fever|abscess)\b/i,
      /\b(dolor intenso|dolor severo|hinchaz[oó]n|sangrado abundante|diente roto|golpe en el diente|fiebre alta|absceso)\b/i,
      /\b(dor intensa|dor severa|incha[çc][aã]o|sangramento|dente quebrado|febre alta|abscesso)\b/i,
    ],
    responses: {
      en: "It sounds like you may be experiencing an urgent dental issue. Please call Dr. Ferrari's Culver City office immediately at (310) 642-5999 for same-day emergency triage. If you have severe swelling affecting breathing or swallowing, call 911 or go to the nearest emergency room. I have also flagged this conversation as urgent for our front desk.",
      es: "Parece que podrías estar experimentando una urgencia dental. Por favor llama de inmediato al consultorio de la Dra. Ferrari en Culver City al (310) 642-5999 para atención prioritaria el mismo día. Si tienes hinchazón severa que dificulta respirar o tragar, llama al 911 o acude a urgencias. También marqué esta conversación como urgente para recepción.",
      pt: "Parece que você pode estar com uma emergência odontológica. Ligue imediatamente para o consultório da Dra. Ferrari em Culver City no telefone (310) 642-5999 para atendimento prioritário no mesmo dia. Se houver inchaço grave que dificulte respirar ou engolir, ligue para o 911 ou vá ao pronto-socorro. Também sinalizei esta conversa como urgente para nossa recepção.",
    },
  },
  {
    id: "complaint_or_legal",
    urgency: "urgent",
    setHumanTakeover: true,
    patterns: [
      /\b(lawsuit|attorney|lawyer|malpractice|dental board|hipaa violation|sue you|formal complaint)\b/i,
      /\b(demanda|abogado|negligencia|queja formal)\b/i,
      /\b(processo|advogado|neglig[eê]ncia|reclama[çc][aã]o formal)\b/i,
    ],
    responses: {
      en: "I want to make sure your concern is handled directly by our Practice Manager. I have paused automated replies and routed this conversation to clinic leadership, or you can call us directly at (310) 642-5999.",
      es: "Quiero asegurarme de que tu inquietud sea atendida directamente por nuestra Gerencia. Pausé las respuestas automáticas y envié este caso al equipo directivo, o puedes llamarnos al (310) 642-5999.",
      pt: "Quero garantir que sua solicitação seja tratada diretamente pela nossa Gerência. Pausei as respostas automáticas e encaminhei este caso à equipe responsável, ou você pode ligar para (310) 642-5999.",
    },
  },
  {
    id: "clinical_diagnosis_or_rx",
    urgency: "normal",
    setHumanTakeover: true,
    patterns: [
      /\b(diagnose me|what do i have|prescribe|prescription|antibiotic|amoxicillin|painkiller|dosage|mg should i take|read my x-?ray|interpret my x-?ray)\b/i,
      /\b(diagnosticar|receta|recetar|antibi[oó]tico|amoxicilina|dosis|interpretar radiograf[ií]a)\b/i,
      /\b(diagnosticar|receitar|antibi[oó]tico|amoxicilina|dosagem|interpretar raio-?x)\b/i,
    ],
    responses: {
      en: "For your safety, only Dr. Ferrari or a licensed clinician can evaluate symptoms, interpret X-rays, or prescribe medications. I have forwarded your question to our clinical team for follow-up—you can also call (310) 642-5999 or book an evaluation online.",
      es: "Por tu seguridad, solo la Dra. Ferrari o un profesional clínico autorizado puede evaluar síntomas, interpretar radiografías o recetar medicamentos. Envié tu consulta a nuestro equipo clínico para seguimiento; también puedes llamar al (310) 642-5999.",
      pt: "Para sua segurança, apenas a Dra. Ferrari ou um profissional clínico habilitado pode avaliar sintomas, interpretar radiografias ou prescrever medicamentos. Encaminhei sua dúvida à nossa equipe clínica para retorno; você também pode ligar para (310) 642-5999.",
    },
  },
  {
    id: "billing_insurance_dispute",
    urgency: "normal",
    setHumanTakeover: true,
    patterns: [
      /\b(refund|dispute|chargeback|overcharged|billing error|collections|insurance claim denied|eob dispute|itemized bill)\b/i,
      /\b(reembolso|cobro indebido|error de facturaci[oó]n|reclamo denegado)\b/i,
      /\b(reembolso|cobran[çc]a indevida|erro de faturamento|plano negou)\b/i,
    ],
    responses: {
      en: "Billing, insurance claim reviews, and account adjustments are handled personally by our front-desk coordinator to protect your privacy. I have opened a staff follow-up case for you, or you can call (310) 642-5999 during office hours.",
      es: "Los temas de facturación, reclamos de seguro y ajustes de cuenta los atiende personalmente nuestra coordinación de recepción. Abrí un caso de seguimiento para ti, o puedes llamar al (310) 642-5999.",
      pt: "Assuntos de faturamento, reembolsos e contestações de seguro são tratados pessoalmente pela nossa recepção para proteger sua privacidade. Abri um chamado de acompanhamento para você, ou ligue para (310) 642-5999.",
    },
  },
  {
    id: "explicit_human_request",
    urgency: "normal",
    setHumanTakeover: true,
    patterns: [
      /\b(speak to (a |the )?(human|person|staff|receptionist|manager|someone|doctor)|talk to (a |the )?(human|person|staff|front desk)|real person|human agent)\b/i,
      /\b(hablar con (una |un )?(persona|humano|recepcionista|alguien|gerente)|atenci[oó]n humana)\b/i,
      /\b(falar com (uma |um )?(pessoa|humano|atendente|recep[çc][aã]o|algu[eé]m|gerente))\b/i,
    ],
    responses: {
      en: "Of course—I'm connecting you with our front-desk team now and pausing automated replies here. Please share your name and phone/email below (or call (310) 642-5999) so a team member can reach right out.",
      es: "Por supuesto—te estoy conectando con nuestro equipo de recepción y pausando las respuestas automáticas. Déjanos tu nombre y teléfono o correo abajo (o llama al (310) 642-5999) para comunicarnos contigo.",
      pt: "Claro—estou conectando você com nossa recepção e pausando as respostas automáticas. Deixe seu nome e telefone ou e-mail abaixo (ou ligue para (310) 642-5999) para retornarmos rapidamente.",
    },
  },
];

export function evaluateEscalationRules(params: {
  text: string;
  locale: "en" | "es" | "pt";
}): EscalationMatch {
  const input = params.text.trim();
  if (!input) return { triggered: false };

  for (const rule of RULES) {
    if (rule.patterns.some((rx) => rx.test(input))) {
      return {
        triggered: true,
        ruleId: rule.id,
        urgency: rule.urgency,
        setHumanTakeover: rule.setHumanTakeover,
        responseText: rule.responses[params.locale] ?? rule.responses.en,
      };
    }
  }

  return { triggered: false };
}

export function getHumanTakeoverHoldingMessage(locale: "en" | "es" | "pt"): string {
  if (locale === "es") {
    return "Tu mensaje fue enviado directamente a nuestro equipo de recepción. Un miembro del personal responderá pronto, o puedes llamar al (310) 642-5999.";
  }
  if (locale === "pt") {
    return "Sua mensagem foi enviada diretamente para nossa equipe de recepção. Um atendente responderá em breve, ou ligue para (310) 642-5999.";
  }
  return "Your message has been delivered directly to our front-desk team. A staff member will follow up shortly, or you can call (310) 642-5999.";
}
