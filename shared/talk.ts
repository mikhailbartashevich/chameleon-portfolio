import * as z from "zod";

/** The conversation with the chameleon. The answer comes back as plain text, a few letters at a time. */

export const LONGEST_QUESTION = 240;
/** Lines the chameleon remembers. More would only cost quota. */
export const MEMORY = 8;

export const Line = z.object({
  who: z.enum(["visitor", "chameleon"]),
  text: z.string().trim().min(1).max(600),
});
export type Line = z.infer<typeof Line>;

export const Talk = z
  .object({
    /** The mood of the page around it. */
    mood: z.string().max(40),
    lines: z.array(Line).min(1).max(MEMORY),
  })
  .refine(({ lines }) => {
    const last = lines.at(-1);
    return last?.who === "visitor" && last.text.length <= LONGEST_QUESTION;
  });
export type Talk = z.infer<typeof Talk>;
