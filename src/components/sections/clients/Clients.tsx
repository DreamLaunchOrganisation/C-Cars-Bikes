import { getContent, getTexts } from "@/lib/content";
import { Reveal } from "@/components/ui/Reveal";
import { TextLines } from "@/components/ui/TextLines";
import { Gallery } from "./Gallery";

export async function Clients() {
  const [{ clients }, t] = await Promise.all([getContent(), getTexts()]);
  if (clients.length === 0) return null;

  return (
    <section id="clients" style={{ paddingTop: 0 }} aria-labelledby="clients-title">
      <div className="wrap">
        <Reveal>
          <Gallery
            photos={clients}
            heading={
              <>
                <p className="eyebrow">{t["clients.eyebrow"]}</p>
                <h2 id="clients-title" className="display">
                  <TextLines text={t["clients.title"]} />
                </h2>
              </>
            }
          />
        </Reveal>
      </div>
    </section>
  );
}
