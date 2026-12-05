import type { Metadata } from "next";
import { Inter, Poppins } from "next/font/google";
import Layout from "@/components/layout/Layout";
import "./globals.css";

const inter = Inter({
  variable: "--font-sans-main",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const poppins = Poppins({
  variable: "--font-heading",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "Culver City Family Dental Center | Dr. Cristiana Ferrari, DDS",
    template: "%s | Culver City Family Dental Center",
  },
  description:
    "New patient dental care in Culver City, CA. Dr. Cristiana Ferrari offers family dentistry, cosmetic dentistry, Invisalign, veneers, whitening, and emergency dental care. Same-day appointments available. ¡Se Habla Español!",
  keywords: [
    "dentist Culver City",
    "family dentist Culver City",
    "cosmetic dentist Los Angeles",
    "Invisalign Culver City",
    "porcelain veneers",
    "teeth whitening",
    "TMJ treatment",
    "emergency dentist Culver City",
    "Dr. Ferrari dentist",
    "family dental center",
    "sedation dentistry",
    "new patient dentist Culver City",
  ],
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://drcrisferrari.com",
    siteName: "Culver City Family Dental Center",
    title: "Culver City Family Dental Center | Dr. Cristiana Ferrari, DDS",
    description:
      "Exceptional general and cosmetic dentistry in Culver City, CA. Over 20 years of experience.",
    images: [
      {
        url: "/images/og-image.jpg",
        width: 1200,
        height: 630,
        alt: "Culver City Family Dental Center",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Culver City Family Dental Center | Dr. Cristiana Ferrari, DDS",
    description:
      "Exceptional general and cosmetic dentistry in Culver City, CA.",
    images: ["/images/og-image.jpg"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  alternates: {
    canonical: "https://drcrisferrari.com",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${poppins.variable} h-full antialiased`}
    >
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
      </head>
      <body className="min-h-full flex flex-col bg-slate-50">
        <Layout>{children}</Layout>
      </body>
    </html>
  );
}
