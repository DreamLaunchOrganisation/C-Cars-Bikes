import { Fragment } from "react";

/** Affiche un texte de l'admin en respectant ses retours à la ligne (sans HTML). */
export function TextLines({ text }: { text: string }) {
  const lines = text.split("\n");
  return lines.map((line, i) => (
    <Fragment key={i}>
      {i > 0 && <br />}
      {line}
    </Fragment>
  ));
}
