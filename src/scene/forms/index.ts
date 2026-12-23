import { chameleon } from "./chameleon.ts";
import type { Form } from "./form.ts";
import { eye } from "./eye.ts";
import { helix } from "./helix.ts";
import { mosaic } from "./mosaic.ts";
import { tunnel } from "./tunnel.ts";
import { iris, rain, sweep } from "./wall.ts";
import { wave } from "./wave.ts";

export const forms = {
  chameleon,
  helix,
  wave,
  eye,
  mosaic,
  tunnel,
  sweep,
  iris,
  rain,
} as const satisfies Record<string, Form>;
export type FormName = keyof typeof forms;
