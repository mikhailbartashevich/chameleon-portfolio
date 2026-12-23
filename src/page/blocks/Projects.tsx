import { projects } from "../../../shared/profile.ts";
import type { Project, ProjectId } from "../../../shared/profile.ts";
import { External } from "../../ui/External.tsx";
import type { BlockProps } from "./block.ts";
import { Section } from "./Section.tsx";

const ProjectItem = ({ id, name, line, detail, stack, url, icon }: Project & { id: ProjectId }) => (
  <li data-project={id}>
    {icon ? (
      <img className="mark" src={icon} alt="" width="56" height="56" />
    ) : (
      <span className="mark" aria-hidden="true">
        {name.slice(0, 1)}
      </span>
    )}
    <h3>
      <External href={url}>{name}</External>
    </h3>
    <p className="line">{line}</p>
    <p className="detail">{detail}</p>
    <p className="stack">{stack.join(", ")}</p>
  </li>
);

export const Projects = ({ block }: BlockProps<"projects">) => (
  <Section block={block}>
    <ul className="items">
      {block.projects.map((id) => (
        <ProjectItem key={id} id={id} {...projects[id]} />
      ))}
    </ul>
  </Section>
);
