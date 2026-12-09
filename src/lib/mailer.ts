import "server-only";
import { Resend } from "resend";

/**
 * Envoi d'e-mails via Resend (https://resend.com).
 * Variables d'environnement : voir .env.example.
 *
 * En développement, si RESEND_API_KEY n'est pas défini, le mail n'est pas envoyé :
 * il est affiché dans le terminal (pratique pour tester le formulaire).
 */

type Mail = {
  /** Destinataire ; CONTACT_TO passe avant s'il est défini. */
  to?: string;
  subject: string;
  text: string;
  replyTo: { name: string; address: string };
  attachments?: { filename: string; content: Buffer; contentType: string }[];
};

/** Expéditeur par défaut : adresse de test Resend, utilisable sans domaine vérifié. */
const DEFAULT_FROM = "Site C/Cars & Bikes <onboarding@resend.dev>";

export async function sendMail({ to: recipient, subject, text, replyTo, attachments }: Mail) {
  const apiKey = process.env.RESEND_API_KEY;
  // L'expéditeur doit appartenir à un domaine vérifié dans Resend (ex. "Site C/Cars & Bikes <site@carbike.be>")
  const from = process.env.CONTACT_FROM || DEFAULT_FROM;
  const to = process.env.CONTACT_TO || recipient;

  if (!to) throw new Error("Aucun destinataire : renseignez l'e-mail dans l'admin ou CONTACT_TO.");

  if (!apiKey) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Resend non configuré : renseignez RESEND_API_KEY.");
    }
    console.info("[mailer] Mode développement — e-mail non envoyé :\n", {
      from,
      to,
      subject,
      replyTo,
      text,
      attachments: attachments?.map((a) => `${a.filename} (${a.content.length} o)`),
    });
    return;
  }

  const { data, error } = await new Resend(apiKey).emails.send({
    from,
    to: [to],
    // L'adresse du visiteur en Reply-To : répondre au mail lui écrit directement
    replyTo: `${replyTo.name.replace(/[<>"]/g, "")} <${replyTo.address}>`,
    subject,
    text,
    attachments: attachments?.map((a) => ({
      filename: a.filename,
      content: a.content,
      contentType: a.contentType,
    })),
  });

  if (error) {
    if (from.includes("@resend.dev")) {
      console.error(
        "[mailer] Expéditeur de test resend.dev : il n'écrit qu'à l'adresse du compte Resend. " +
          "Vérifiez un domaine et définissez CONTACT_FROM pour écrire ailleurs.",
      );
    }
    throw new Error(`Resend a refusé l'envoi : ${error.message}`);
  }
  return data;
}
