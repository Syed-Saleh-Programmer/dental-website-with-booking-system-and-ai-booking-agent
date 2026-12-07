import { defineQuery } from "next-sanity";

export const PRACTICE_SETTINGS_QUERY = defineQuery(`
  *[_type == "practiceSettings"][0]{
    _id,
    practiceName,
    phone,
    email,
    address,
    languages,
    publicHours[]{
      _key,
      label,
      hours
    },
    seoDescription
  }
`);

export const FAQS_QUERY = defineQuery(`
  *[_type == "faqItem" && (locale == $locale || !defined(locale))] | order(order asc){
    _id,
    question,
    answer,
    locale,
    order
  }
`);

export const SERVICE_PAGES_QUERY = defineQuery(`
  *[_type == "servicePage" && (locale == $locale || !defined(locale))] | order(title asc){
    _id,
    title,
    slug,
    locale,
    bookingServiceKey,
    summary,
    seoTitle,
    seoDescription
  }
`);

export const SERVICE_PAGE_BY_SLUG_QUERY = defineQuery(`
  *[_type == "servicePage" && slug.current == $slug && (locale == $locale || !defined(locale))][0]{
    _id,
    title,
    slug,
    locale,
    bookingServiceKey,
    summary,
    sections[]{
      _key,
      heading,
      description,
      highlights
    },
    seoTitle,
    seoDescription
  }
`);

export const TEAM_MEMBERS_QUERY = defineQuery(`
  *[_type == "teamMember"] | order(_createdAt asc){
    _id,
    name,
    credentials,
    bio,
    languages,
    portrait,
    portraitAlt
  }
`);

export const TESTIMONIALS_QUERY = defineQuery(`
  *[_type == "testimonial"] | order(_createdAt desc){
    _id,
    patientLabel,
    serviceCategory,
    quote,
    rating
  }
`);
