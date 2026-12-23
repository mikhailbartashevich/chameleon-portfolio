import type { CSSProperties } from "react";
import { roles } from "../../../shared/profile.ts";
import type { Role } from "../../../shared/profile.ts";
import type { BlockProps } from "./block.ts";
import { formatPeriod, monthsIn } from "./period.ts";
import { Section } from "./Section.tsx";

export function Experience({ block }: BlockProps<"experience">) {
  const newestFirst = block.roles
    .map((id): Role & { id: string } => ({ id, ...roles[id] }))
    .sort((a, b) => b.from.localeCompare(a.from));
  const longest = Math.max(...newestFirst.map((role) => monthsIn(role)));
  return (
    <Section block={block}>
      <ol className="roles">
        {newestFirst.map((role, index) => (
          <li
            key={role.id}
            data-same-company={role.company === newestFirst[index - 1]?.company || undefined}
            style={{ "--share": monthsIn(role) / longest } as CSSProperties}
          >
            <h3>{role.company}</h3>
            <p className="title">{role.title}</p>
            <p className="when">{formatPeriod(role)}</p>
            {block.variant === "strata" && <span className="bar" aria-hidden="true" />}
            <p className="detail">{role.detail}</p>
          </li>
        ))}
      </ol>
    </Section>
  );
}
