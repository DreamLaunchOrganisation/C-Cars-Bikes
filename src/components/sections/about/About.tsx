import { getTexts } from "@/lib/content";
import { Reveal } from "@/components/ui/Reveal";
import { TextLines } from "@/components/ui/TextLines";
import styles from "./About.module.css";

const STATS = ["stat1", "stat2", "stat3"] as const;

export async function About() {
  const t = await getTexts();
  return (
    <section id="atelier" className={styles.about} aria-labelledby="about-title">
      <div className={`wrap ${styles.grid}`}>
        <Reveal>
          <p className="eyebrow">{t["about.eyebrow"]}</p>
          <h2 id="about-title" className={`display ${styles.title}`}>
            <TextLines text={t["about.title"]} />
          </h2>
          <p className={styles.sig}>
            <b aria-hidden="true">●</b> {t["about.signature"]}
          </p>
        </Reveal>

        <Reveal className={styles.text}>
          <p>
            <TextLines text={t["about.paragraph1"]} />
          </p>
          <p>
            <TextLines text={t["about.paragraph2"]} />
          </p>
          <dl className={styles.stats}>
            {STATS.map((stat) => (
              <div key={stat} className={styles.stat}>
                <dt>{t[`about.${stat}.value`]}</dt>
                <dd>{t[`about.${stat}.label`]}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
    </section>
  );
}
