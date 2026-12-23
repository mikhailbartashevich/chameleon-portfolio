import type { Block } from "../../../shared/page/spec.ts";
import { About } from "./About.tsx";
import { Article } from "./Article.tsx";
import { Contact } from "./Contact.tsx";
import { Experience } from "./Experience.tsx";
import { Hero } from "./Hero.tsx";
import { Projects } from "./Projects.tsx";
import { Quote } from "./Quote.tsx";
import { Skills } from "./Skills.tsx";

export function BlockView({ block }: { block: Block }) {
  switch (block.t) {
    case "hero":
      return <Hero block={block} />;
    case "about":
      return <About block={block} />;
    case "experience":
      return <Experience block={block} />;
    case "projects":
      return <Projects block={block} />;
    case "skills":
      return <Skills block={block} />;
    case "quote":
      return <Quote />;
    case "article":
      return <Article block={block} />;
    case "contact":
      return <Contact block={block} />;
  }
}
