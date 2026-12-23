import { quote } from "../../../shared/profile.ts";

export const Quote = () => (
  <figure className="block quote" data-block="quote">
    <blockquote>{quote.text}</blockquote>
    <figcaption>
      {quote.by}, {quote.title}
    </figcaption>
  </figure>
);
