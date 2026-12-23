import { article, notes, person, projects, quote, roles, skills } from "../../shared/profile.ts";
import type { Role } from "../../shared/profile.ts";

const list = (entries: Record<string, string>) =>
  Object.entries(entries)
    .map(([id, text]) => `- ${id}: ${text}`)
    .join("\n");

const facts = <T extends object>(source: T, line: (value: T[keyof T]) => string) =>
  list(Object.fromEntries(Object.entries(source).map(([id, v]) => [id, line(v as T[keyof T])])));

const about = `Notes:
${list(notes)}`;
const others = `Skills: ${Object.keys(skills).join(", ")}
Quote: from ${quote.by}, ${quote.title}
Article: ${article.title}`;

/** Short, with ids, for an editor who picks from them. */
export const catalogue = `${about}
Roles:
${facts(roles, (r) => `${r.title}, ${r.company}. ${r.detail}`)}
Projects:
${facts(projects, (p) => `${p.name}. ${p.line}`)}
${others}`;

const years = ({ from, to }: Role) => `${from} to ${to ?? "now"}`;

/** Everything there is to know, for answering questions. */
export const dossier = `${person.name}, ${person.role}, ${person.place}.
${about}
Roles:
${facts(roles, (r) => `${r.title}, ${r.company}, ${years(r)}, ${r.place}. ${r.detail}`)}
Projects, all on GitHub:
${facts(projects, (p) => `${p.name}. ${p.line} ${p.detail} Built with ${p.stack.join(", ")}.`)}
${others}. ${article.detail}
The only ways to reach him that you know: the LinkedIn and GitHub links on this page.`;
