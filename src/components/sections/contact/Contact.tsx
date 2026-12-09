import { Fragment } from "react";
import { site } from "@/data/site";
import { getContent, getTexts } from "@/lib/content";
import { phoneLinks } from "@/lib/content/phone";
import { Icon } from "@/components/ui/Icon";
import { Reveal } from "@/components/ui/Reveal";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { ContactForm } from "./ContactForm";
import { OpeningHours } from "./OpeningHours";
import styles from "./Contact.module.css";

/** Longueur maximale d'une ligne du titre gardée entière. */
const NOWRAP_MAX = 18;

export async function Contact() {
  const { address } = site;
  const [{ contact, openingHours }, t] = await Promise.all([getContent(), getTexts()]);
  const phone = phoneLinks(contact.phoneDisplay);

  return (
    <section id="contact" aria-labelledby="contact-title">
      <div className="wrap">
        <SectionHeading
          id="contact-title"
          eyebrow={t["contact.eyebrow"]}
          // Une ligne courte du titre reste entière (« Une question ? » ne se coupe pas) ;
          // une ligne longue saisie dans l'admin peut passer à la ligne, sinon elle déborderait sur téléphone
          title={t["contact.title"].split("\n").map((line, i) => (
            <Fragment key={i}>
              {i > 0 && <br />}
              <span className={line.length <= NOWRAP_MAX ? styles.nowrap : undefined}>{line}</span>
            </Fragment>
          ))}
          aside={t["contact.intro"]}
        />

        <Reveal className={styles.grid}>
          <div className={styles.box}>
            <h3 className={styles.boxTitle}>{t["contact.formTitle"]}</h3>
            <ContactForm />
          </div>

          <div className={styles.side}>
            <OpeningHours hours={openingHours} title={t["contact.hoursTitle"]} />

            <address className={`${styles.box} ${styles.info}`}>
              <h3 className={styles.boxTitle}>{t["contact.infoTitle"]}</h3>
              <a href={phone.href}>
                <Icon name="phone" strokeWidth={2} />
                {contact.phoneDisplay}
              </a>
              <a href={`mailto:${contact.email}`}>
                <Icon name="mail" strokeWidth={2} />
                {contact.email}
              </a>
              <a href={site.maps.link} target="_blank" rel="noopener noreferrer">
                <Icon name="pin" strokeWidth={2} />
                <span>
                  {address.street}
                  <br />
                  {address.postalCode} {address.city}, {address.country}
                </span>
              </a>
            </address>
          </div>
        </Reveal>

        <Reveal className={styles.map}>
          <iframe title="Plan d'accès à l'atelier" src={site.maps.embed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
        </Reveal>
      </div>
    </section>
  );
}
