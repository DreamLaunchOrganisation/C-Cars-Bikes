import { serviceIcons } from "@/data/services";
import { getTexts } from "@/lib/content";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { TextLines } from "@/components/ui/TextLines";
import styles from "./Services.module.css";

export async function Services() {
  const t = await getTexts();
  return (
    <section id="services" aria-labelledby="services-title">
      <div className="wrap">
        <SectionHeading
          id="services-title"
          eyebrow={t["services.eyebrow"]}
          title={<TextLines text={t["services.title"]} />}
          aside={t["services.intro"]}
        />
        <Reveal as="ul" className={styles.grid}>
          {/* Textes des cartes modifiables dans l'admin ; les icônes restent fixes */}
          {serviceIcons.map(({ card, icon }, i) => (
            <li key={card} className={styles.card}>
              <span className={styles.num}>/{String(i + 1).padStart(2, "0")}</span>
              <Icon name={icon} className={styles.icon} />
              <h3>{t[`services.${card}.title`]}</h3>
              <p>{t[`services.${card}.text`]}</p>
            </li>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
