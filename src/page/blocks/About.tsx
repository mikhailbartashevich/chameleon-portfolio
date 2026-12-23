import { notes } from "../../../shared/profile.ts";
import type { BlockProps } from "./block.ts";
import { Section } from "./Section.tsx";

export const About = ({ block }: BlockProps<"about">) => (
  <Section block={block}>
    <div className="notes">
      {block.notes.map((id) => (
        <p key={id}>{notes[id]}</p>
      ))}
    </div>
  </Section>
);
