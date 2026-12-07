import "server-only";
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
