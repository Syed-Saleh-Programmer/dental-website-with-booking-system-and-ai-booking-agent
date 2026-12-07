import Header from "./Header";
import Footer from "./Footer";
import BackToTop from "../ui/BackToTop";
import SiteShell from "./SiteShell";
import { getPublishedClinicContent } from "@/lib/server/content/clinic-content";

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const clinicContent = await getPublishedClinicContent();

  return (
    <SiteShell
      header={
        <Header
          phone={clinicContent.phone}
          address={clinicContent.address}
          publicHours={clinicContent.publicHours}
        />
      }
      footer={
        <Footer
          phone={clinicContent.phone}
          email={clinicContent.email}
          address={clinicContent.address}
          publicHours={clinicContent.publicHours}
        />
      }
      backToTop={<BackToTop />}
    >
      {children}
    </SiteShell>
  );
}
