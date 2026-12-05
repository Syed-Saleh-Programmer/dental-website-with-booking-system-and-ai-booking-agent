/**
 * Sanity v3/v4 Schema Definitions for Culver City Family Dental Center
 * Covers practice settings, service pages, team credentials, FAQs, insurance,
 * and approved testimonials with English/Spanish/Portuguese translation support.
 */

export interface SanityField {
  name: string;
  title: string;
  type: string;
  options?: Record<string, unknown>;
}

export interface SanitySchemaType {
  name: string;
  title: string;
  type: "document";
  fields: SanityField[];
}

export const clinicSanitySchemas: SanitySchemaType[] = [
  {
    name: "practiceSettings",
    title: "Practice Settings",
    type: "document",
    fields: [
      { name: "practiceName", title: "Practice Name", type: "string" },
      { name: "phone", title: "Phone", type: "string" },
      { name: "email", title: "Email", type: "string" },
      { name: "address", title: "Street Address", type: "text" },
      { name: "languages", title: "Languages Spoken", type: "array" },
      { name: "publicHours", title: "Displayed Public Hours", type: "array" },
      { name: "seoDescription", title: "Default SEO Description", type: "text" },
    ],
  },
  {
    name: "servicePage",
    title: "Service Page",
    type: "document",
    fields: [
      { name: "title", title: "Title", type: "string" },
      { name: "slug", title: "Route Slug", type: "slug" },
      { name: "locale", title: "Language (en / es / pt)", type: "string" },
      { name: "bookingServiceKey", title: "Supabase Bookable Service Key", type: "string" },
      { name: "summary", title: "Summary", type: "text" },
      { name: "sections", title: "Treatments & Details", type: "array" },
      { name: "seoTitle", title: "SEO Title", type: "string" },
      { name: "seoDescription", title: "SEO Description", type: "text" },
    ],
  },
  {
    name: "faqItem",
    title: "FAQ Item",
    type: "document",
    fields: [
      { name: "question", title: "Question", type: "string" },
      { name: "answer", title: "Answer", type: "text" },
      { name: "locale", title: "Language (en / es / pt)", type: "string" },
      { name: "approvedForAi", title: "Approved for AI Support Corpus", type: "boolean" },
      { name: "order", title: "Sort Order", type: "number" },
    ],
  },
  {
    name: "teamMember",
    title: "Team Member",
    type: "document",
    fields: [
      { name: "name", title: "Full Name", type: "string" },
      { name: "credentials", title: "Credentials", type: "string" },
      { name: "bio", title: "Biography", type: "text" },
      { name: "languages", title: "Languages", type: "array" },
      { name: "portraitAlt", title: "Portrait Alt Text", type: "string" },
    ],
  },
  {
    name: "testimonial",
    title: "Approved Testimonial",
    type: "document",
    fields: [
      { name: "patientLabel", title: "Patient Display Name", type: "string" },
      { name: "serviceCategory", title: "Service Category", type: "string" },
      { name: "quote", title: "Quote", type: "text" },
      { name: "rating", title: "Rating (1-5)", type: "number" },
    ],
  },
];
