import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ContentRefresher } from "@/components/layout/ContentRefresher";

/** Mise en page du site public (l'admin a la sienne). */
export default function SiteLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <ContentRefresher />
      <Header />
      <main>{children}</main>
      <Footer />
    </>
  );
}
