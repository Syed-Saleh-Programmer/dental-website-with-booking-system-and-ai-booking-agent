import "server-only";
import { CLINIC_CONFIG } from "@/config/clinic";
import { isSanityConfigured } from "@/sanity/env";
import { sanityFetch } from "@/sanity/lib/live";
import { FAQS_QUERY, PRACTICE_SETTINGS_QUERY } from "@/sanity/lib/queries";

export interface ClinicPublicContent {
  practiceName: string;
  phone: string;
  email: string;
  address: string;
  languages: string[];
  publicHours: Array<{ _key?: string; label: string; hours: string }>;
  faqs: Array<{ _id?: string; question: string; answer: string }>;
}

const DEFAULT_PUBLIC_CONTENT: ClinicPublicContent = {
  practiceName: CLINIC_CONFIG.name,
  phone: CLINIC_CONFIG.phone,
  email: CLINIC_CONFIG.email,
  address: CLINIC_CONFIG.address,
  languages: ["English", "Spanish", "Portuguese"],
  publicHours: CLINIC_CONFIG.publicHoursSummary,
  faqs: [
    {
      question: "Do you accept new patients?",
      answer:
        "Yes. Dr. Ferrari and our Culver City team welcome new patients of all ages with calm, unhurried care in English, Spanish, and Portuguese.",
    },
    {
      question: "Do you accept insurance and financing?",
      answer:
        "Yes. We work with major PPO dental insurance plans and offer flexible monthly financing through CareCredit and Cherry with clear upfront estimates.",
    },
    {
      question: "Do you treat dental emergencies?",
      answer:
        "Yes. Call us immediately at (310) 642-5999 or book an emergency evaluation online for same-day urgent care during clinic hours.",
    },
  ],
};

/**
 * Fetches published clinic copy from Sanity when configured, falling back
 * deterministically to approved static clinic copy when CMS env vars are unset.
 */
export async function getPublishedClinicContent(
  locale = "en"
): Promise<ClinicPublicContent> {
  if (!isSanityConfigured) {
    return DEFAULT_PUBLIC_CONTENT;
  }

  try {
    const [{ data: settings }, { data: faqs }] = await Promise.all([
      sanityFetch({
        query: PRACTICE_SETTINGS_QUERY,
        stega: false,
        tags: ["sanity-clinic-content"],
      }),
      sanityFetch({
        query: FAQS_QUERY,
        params: { locale },
        stega: false,
        tags: ["sanity-clinic-content"],
      }),
    ]);

    const mappedHours =
      settings?.publicHours?.flatMap((item) =>
        item.label && item.hours
          ? [{ _key: item._key, label: item.label, hours: item.hours }]
          : []
      ) ?? [];

    const mappedFaqs =
      faqs?.flatMap((item) =>
        item.question && item.answer
          ? [{ _id: item._id, question: item.question, answer: item.answer }]
          : []
      ) ?? [];

    return {
      practiceName:
        settings?.practiceName || DEFAULT_PUBLIC_CONTENT.practiceName,
      phone: settings?.phone || DEFAULT_PUBLIC_CONTENT.phone,
      email: settings?.email || DEFAULT_PUBLIC_CONTENT.email,
      address: settings?.address || DEFAULT_PUBLIC_CONTENT.address,
      languages:
        settings?.languages && settings.languages.length > 0
          ? settings.languages
          : DEFAULT_PUBLIC_CONTENT.languages,
      publicHours:
        mappedHours.length > 0
          ? mappedHours
          : DEFAULT_PUBLIC_CONTENT.publicHours,
      faqs: mappedFaqs.length > 0 ? mappedFaqs : DEFAULT_PUBLIC_CONTENT.faqs,
    };
  } catch {
    return DEFAULT_PUBLIC_CONTENT;
  }
}
