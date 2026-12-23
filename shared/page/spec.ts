import * as z from "zod";
import { notes, projects, roles, skills } from "../profile.ts";
import type { NoteId, ProjectId, RoleId, SkillId } from "../profile.ts";

/**
 * The page protocol. A composer (model or local) writes one JSON object at a time:
 * first a theme, then blocks. Each part is validated alone, so one bad part never costs the page.
 */

// The site forbids eval, so Zod must not try to compile its validators.
z.config({ jitless: true });

export const options = {
  display: ["grotesk", "editorial", "poster", "round", "wide", "mono", "pixel"],
  body: ["sans", "serif", "legible", "mono"],
  density: ["airy", "regular", "dense"],
  loudness: ["quiet", "normal", "loud"],
  motion: ["still", "gentle", "lively"],
  pattern: ["bands", "spots", "fade", "plain"],
  bead: ["scales", "spheres", "cubes", "shards"],
  finish: ["matte", "gloss", "metal", "pearl"],
  light: ["day", "studio", "dusk", "neon"],
  layout: ["scroll", "sidebar", "bento", "stack", "reel"],
  shot: ["perch", "closeup", "tiny", "terrain", "tunnel"],
  entrance: ["rise", "slam", "type", "drift", "swing"],
  transition: ["sweep", "iris", "rain"],
} as const;

/** Models drop the "#" now and then. */
const hex = z
  .string()
  .transform((s) => `#${s.trim().toLowerCase().replace(/^#/, "")}`)
  .pipe(z.string().regex(/^#[0-9a-f]{6}$/));

/** Cuts at a word boundary, because models overshoot limits. */
const copy = (max: number) =>
  z
    .string()
    .transform((s) => s.replace(/\s+/g, " ").trim())
    .transform((s) => (s.length <= max ? s : `${s.slice(0, max).replace(/\s+\S*$/, "")}…`))
    .pipe(z.string().min(1));

const pick = <const T extends readonly [string, ...string[]]>(values: T, fallback: T[number]) =>
  z
    .string()
    .transform((s) => s.trim().toLowerCase())
    .pipe(z.enum(values))
    .catch(fallback as never);

const ids = <Id extends string>(source: Record<Id, unknown>, max: number) =>
  z
    .array(z.string())
    .transform((list) =>
      [...new Set(list)].filter((id): id is Id => Object.hasOwn(source, id)).slice(0, max),
    )
    .refine((list) => list.length > 0);

const title = copy(70);
const note = copy(200).optional().catch(undefined);

export const Theme = z.object({
  t: z.literal("theme"),
  mood: copy(32),
  bg: hex,
  ink: hex,
  accent: hex,
  accent2: hex,
  display: pick(options.display, "grotesk"),
  body: pick(options.body, "sans"),
  radius: z.coerce.number().min(0).max(32).catch(8),
  density: pick(options.density, "regular"),
  loudness: pick(options.loudness, "normal"),
  motion: pick(options.motion, "gentle"),
  pattern: pick(options.pattern, "bands"),
  bead: pick(options.bead, "scales"),
  finish: pick(options.finish, "gloss"),
  light: pick(options.light, "studio"),
  layout: pick(options.layout, "scroll"),
  shot: pick(options.shot, "perch"),
  entrance: pick(options.entrance, "rise"),
  transition: pick(options.transition, "sweep"),
});
export type Theme = z.infer<typeof Theme>;

export const Block = z.discriminatedUnion("t", [
  z.object({
    t: z.literal("hero"),
    variant: pick(["poster", "split", "terminal", "letter"], "poster"),
    headline: copy(110),
    lede: copy(260),
  }),
  z.object({
    t: z.literal("about"),
    variant: pick(["columns", "statement"], "statement"),
    title,
    // Models like to rewrite the notes. The visitor then gets the real ones.
    notes: ids<NoteId>(notes, 3).catch(["platform", "product"]),
  }),
  z.object({
    t: z.literal("experience"),
    variant: pick(["ledger", "strata", "story", "names"], "ledger"),
    title,
    note,
    roles: ids<RoleId>(roles, 7),
  }),
  z.object({
    t: z.literal("projects"),
    variant: pick(["cards", "index", "spotlight"], "cards"),
    title,
    note,
    projects: ids<ProjectId>(projects, 7),
  }),
  z.object({
    t: z.literal("skills"),
    variant: pick(["flow", "tags"], "tags"),
    title,
    skills: ids<SkillId>(skills, 18),
  }),
  z.object({ t: z.literal("quote") }),
  z.object({ t: z.literal("article"), title }),
  z.object({ t: z.literal("contact"), title, note }),
]);
export type Block = z.infer<typeof Block>;
export type BlockKind = Block["t"];

export const Part = z.union([Theme, Block]);
export type Part = z.infer<typeof Part>;

export const LONGEST_VIBE = 140;

export const Brief = z.object({
  vibe: z.string().trim().max(LONGEST_VIBE),
  hour: z.int().min(0).max(23),
  weekday: z.enum(["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]),
  scheme: z.enum(["light", "dark"]),
  device: z.enum(["phone", "tablet", "desktop"]),
  calm: z.boolean(),
  /** The page being replaced, so a new one does not look the same. */
  previous: z.string().max(100).optional(),
});
export type Brief = z.infer<typeof Brief>;

/** What the worker sends, one JSON document per line. */
export type Wire = { by: string } | Part;
