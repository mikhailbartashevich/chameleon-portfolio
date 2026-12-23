import type { Theme } from "./spec.ts";

/** How the scene is framed. Beside a sidebar there is room for the chameleon on its branch only. */
export const shotOf = ({ layout, shot }: Pick<Theme, "layout" | "shot">): Theme["shot"] =>
  layout === "sidebar" ? "perch" : shot;
