import { chameleon } from "./chameleon.ts";
import type { Form } from "./form.ts";
import { helix } from "./helix.ts";
import { orb } from "./orb.ts";
import { tunnel } from "./tunnel.ts";
import { iris, rain, sweep } from "./wall.ts";
import { wave } from "./wave.ts";

export const forms = {
  chameleon,
  helix,
  wave,
  orb,
  tunnel,
  sweep,
  iris,
  rain,
} as const satisfies Record<string, Form>;
export type FormName = keyof typeof forms;
