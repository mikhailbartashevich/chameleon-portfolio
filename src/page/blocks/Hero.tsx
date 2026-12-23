import { person } from "../../../shared/profile.ts";
import { Headline } from "../../ui/Headline.tsx";
import type { BlockProps } from "./block.ts";

const PROMPT = "mikhail@warsaw ~ %";

const Facts = () => (
  <dl className="facts">
    <div>
      <dt>Now</dt>
      <dd>{person.role}</dd>
    </div>
    <div>
      <dt>Before</dt>
      <dd>Revolut, Sii Poland, EPAM Systems</dd>
    </div>
  </dl>
);

export function Hero({ block: { variant, headline, lede } }: BlockProps<"hero">) {
  const terminal = variant === "terminal";
  return (
    <section className="block hero" data-block="hero" data-variant={variant}>
      <div className="perch" data-perch="hero" />
      <div className="words">
        {terminal && (
          <p className="prompt" aria-hidden="true">
            {PROMPT} whoami
          </p>
        )}
        <Headline>{headline}</Headline>
        <p className="lede">{lede}</p>
        {variant === "split" && <Facts />}
        {variant === "letter" && <p className="signature">Mikhail</p>}
        {terminal && (
          <p className="prompt" aria-hidden="true">
            {PROMPT} <span className="caret" />
          </p>
        )}
      </div>
    </section>
  );
}
