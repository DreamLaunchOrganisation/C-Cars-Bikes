import { site } from "@/data/site";
import { getTexts } from "@/lib/content";
import { TextLines } from "@/components/ui/TextLines";
import { HeroLogo } from "./HeroLogo";
import { HeroSlideshow } from "./HeroSlideshow";
import styles from "./Hero.module.css";

export async function Hero() {
  const t = await getTexts();
  return (
    <section className={styles.hero} aria-labelledby="hero-title">
      <div className={`wrap ${styles.grid}`}>
        <div className={styles.intro}>
          <h1 id="hero-title">
            <span className="sr-only">{site.name}, atelier auto et moto à Trazegnies</span>
            <HeroLogo />
          </h1>
          <p className={styles.lead}>
            <TextLines text={t["hero.lead"]} />
          </p>
          <div className={styles.ctas}>
            <a href="#contact" className="btn btn-primary">
              {t["hero.ctaPrimary"]}
            </a>
            <a href="#services" className="btn btn-ghost">
              {t["hero.ctaSecondary"]}
            </a>
          </div>
        </div>

        <HeroSlideshow />
      </div>
    </section>
  );
}
