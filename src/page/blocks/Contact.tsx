import { person } from "../../../shared/profile.ts";
import { External } from "../../ui/External.tsx";
import type { BlockProps } from "./block.ts";
import { Section } from "./Section.tsx";

export const Contact = ({ block }: BlockProps<"contact">) => (
  <Section block={block}>
    <p className="actions">
      <External href={person.links.linkedin}>Message me on LinkedIn</External>
      <External href={person.links.github}>See my GitHub</External>
    </p>
    <div className="perch" data-perch="contact" data-branch="both" />
  </Section>
);
