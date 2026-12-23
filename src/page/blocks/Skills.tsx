import { skills } from "../../../shared/profile.ts";
import type { BlockProps } from "./block.ts";
import { Section } from "./Section.tsx";

export const Skills = ({ block }: BlockProps<"skills">) => (
  <Section block={block}>
    <ul className="skill-list">
      {block.skills.map((id) => (
        <li key={id}>{skills[id]}</li>
      ))}
    </ul>
  </Section>
);
