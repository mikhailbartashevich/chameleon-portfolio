import { article } from "../../../shared/profile.ts";
import { External } from "../../ui/External.tsx";
import type { BlockProps } from "./block.ts";
import { Section } from "./Section.tsx";

export const Article = ({ block }: BlockProps<"article">) => (
  <Section block={block}>
    <p className="article-link">
      <External href={article.url}>{article.title}</External>
    </p>
    <p className="detail">{article.detail}</p>
  </Section>
);
