import Header from "./Header";
import Footer from "./Footer";
import BackToTop from "../ui/BackToTop";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      <main className="flex-1">{children}</main>
      <Footer />
      <BackToTop />
    </>
  );
}
