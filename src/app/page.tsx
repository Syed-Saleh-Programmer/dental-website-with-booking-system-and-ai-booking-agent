import Hero from "@/components/sections/Hero";
import AuthorityBadges from "@/components/sections/AuthorityBadges";
import About from "@/components/sections/About";
import Services from "@/components/sections/Services";
import Gallery from "@/components/sections/Gallery";
import Insurance from "@/components/sections/Insurance";
import FAQ from "@/components/sections/FAQ";
import Contact from "@/components/sections/Contact";

export default function Home() {
  return (
    <>
      <Hero />
      <AuthorityBadges />
      <About />
      <Services />
      <Gallery />
      <Insurance />
      <FAQ />
      <Contact />
    </>
  );
}
