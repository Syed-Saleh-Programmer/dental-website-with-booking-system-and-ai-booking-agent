import "server-only";

export interface ClinicPublicContent {
  practiceName: string;
  phone: string;
  email: string;
  address: string;
  languages: string[];
  publicHours: Array<{ label: string; hours: string }>;
  faqs: Array<{ question: string; answer: string }>;
}

const DEFAULT_PUBLIC_CONTENT: ClinicPublicContent = {
  practiceName: "Culver City Family Dental Center",
  phone: "(310) 642-5999",
  email: "info@drcrisferrari.com",
  address: "5859 Uplander Way, Culver City, CA 90230",
  languages: ["English", "Spanish", "Portuguese"],
  publicHours: [
    { label: "Mon – Fri", hours: "8:00 AM – 5:00 PM" },
    { label: "Saturday", hours: "By Appointment" },
    { label: "Sunday", hours: "Closed" },
  ],
  faqs: [
    {
      question: "Do you accept new patients?",
      answer:
        "Yes. We welcome new patients of all ages and are happy to help you schedule a first visit, review your dental history, and create a personalized treatment plan.",
    },
    {
      question: "Do you accept insurance?",
      answer:
        "Yes, we work with most major PPO dental insurance plans and will help maximize your benefits before any treatment.",
    },
    {
      question: "Do you treat dental emergencies?",
      answer:
        "Yes. Call us immediately at (310) 642-5999 or book an emergency evaluation online for same-day urgent care.",
    },
  ],
};

/**
 * Fetches published clinic copy from Sanity when configured, falling back
 * deterministically to approved static clinic copy when CMS env vars are unset.
 */
export async function getPublishedClinicContent(): Promise<ClinicPublicContent> {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production";

  if (!projectId) {
    return DEFAULT_PUBLIC_CONTENT;
  }

  try {
    const query = encodeURIComponent(
      `*[_type == "practiceSettings"][0]{practiceName, phone, email, address, languages, publicHours, "faqs": *[_type == "faqItem"]|order(order asc){question, answer}}`
    );
    const url = `https://${projectId}.apicdn.sanity.io/v2025-01-01/data/query/${dataset}?query=${query}`;
    const res = await fetch(url, {
      next: { tags: ["sanity-clinic-content"], revalidate: 3600 },
    });
    if (!res.ok) return DEFAULT_PUBLIC_CONTENT;
    const json = (await res.json()) as { result?: Partial<ClinicPublicContent> };
    if (!json.result) return DEFAULT_PUBLIC_CONTENT;

    return {
      ...DEFAULT_PUBLIC_CONTENT,
      ...json.result,
      faqs:
        json.result.faqs && json.result.faqs.length > 0
          ? json.result.faqs
          : DEFAULT_PUBLIC_CONTENT.faqs,
    };
  } catch {
    return DEFAULT_PUBLIC_CONTENT;
  }
}
