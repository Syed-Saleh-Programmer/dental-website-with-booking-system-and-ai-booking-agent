import Hero from "@/components/sections/Hero";
import AuthorityBadges from "@/components/sections/AuthorityBadges";
import About from "@/components/sections/About";
import Services from "@/components/sections/Services";
import Gallery from "@/components/sections/Gallery";
import Insurance from "@/components/sections/Insurance";
import FAQ from "@/components/sections/FAQ";
import Contact from "@/components/sections/Contact";
import { getPublishedClinicContent } from "@/lib/server/content/clinic-content";

export default async function Home() {
  const clinicContent = await getPublishedClinicContent();

  return (
    <>
      <Hero />
      <AuthorityBadges />
      <About />
      <Services />
      <Gallery />
      <Insurance />
      <FAQ faqs={clinicContent.faqs} />
      <Contact
        phone={clinicContent.phone}
        address={clinicContent.address}
        publicHours={clinicContent.publicHours}
      />
    </>
  );
}
