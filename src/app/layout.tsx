import type { Metadata, Viewport } from "next";
import { site } from "@/data/site";
import { getTexts } from "@/lib/content";
import { anton, inter, jetbrainsMono } from "./fonts";
import "./globals.css";

/** La description Google est modifiable dans l'admin (getTexts lit le contenu mis en cache). */
export async function generateMetadata(): Promise<Metadata> {
  const description = (await getTexts())["seo.description"];
  return {
    metadataBase: new URL(site.url),
    title: {
      default: `${site.name} · Atelier auto & moto à Trazegnies`,
      template: `%s · ${site.name}`,
    },
    description,
    keywords: [
      "garage moto Trazegnies",
      "atelier auto moto",
      "carburateur Weber",
      "Dell'Orto",
      "cartographie",
      "restauration oldtimer",
      "préparation moto",
      "Courcelles",
      "Charleroi",
    ],
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      locale: "fr_BE",
      url: site.url,
      siteName: site.name,
      title: `${site.name} · Atelier auto & moto`,
      description,
    },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = {
  themeColor: "#141414",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr-BE" data-scroll-behavior="smooth" className={`${anton.variable} ${inter.variable} ${jetbrainsMono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
