import { Color, DirectionalLight, Group, HemisphereLight } from "three";
import type { Theme } from "../../../shared/page/spec.ts";
import { resolveTokens } from "../../../shared/theme/tokens.ts";

interface Lamp {
  power: number;
  position: readonly [number, number, number];
}
interface Setup {
  key: Lamp & { color: string };
  /** From behind, in the second accent. */
  rim: Lamp & { whiteness: number };
  /** From below, in the first accent. */
  bounce: number;
  sky: number;
  /** Strength of the reflections. */
  room: number;
}

const SETUPS: Record<Theme["light"], Setup> = {
  day: {
    key: { color: "#fff6e6", power: 3.2, position: [-4, 7, 6] },
    rim: { power: 1.2, position: [5, 2, -4], whiteness: 0.45 },
    bounce: 0.8,
    sky: 1.5,
    room: 0.55,
  },
  studio: {
    key: { color: "#ffffff", power: 2.6, position: [-5, 4, 7] },
    rim: { power: 2.4, position: [6, 4, -3], whiteness: 0.45 },
    bounce: 0.8,
    sky: 0.7,
    room: 0.9,
  },
  dusk: {
    key: { color: "#ffb27a", power: 3.6, position: [-7, 1.6, 4] },
    rim: { power: 3.2, position: [6, 3, -4], whiteness: 0.45 },
    bounce: 0.8,
    sky: 0.55,
    room: 0.4,
  },
  neon: {
    key: { color: "#dfe6ff", power: 1.5, position: [-3, 5, 6] },
    rim: { power: 7, position: [6, 1, -2], whiteness: 0.1 },
    bounce: 5,
    sky: 0.4,
    room: 0.5,
  },
};
const WHITE = new Color("#ffffff");

export class Lighting {
  readonly group = new Group();
  readonly #sky = new HemisphereLight();
  readonly #key = new DirectionalLight();
  readonly #rim = new DirectionalLight();
  readonly #bounce = new DirectionalLight();

  constructor() {
    this.#bounce.position.set(-6, -2, -2);
    this.group.add(this.#sky, this.#key, this.#rim, this.#bounce);
  }

  /** Returns the strength of the reflections, which belongs to the scene and not to a lamp. */
  wear(theme: Theme): number {
    const { key, rim, bounce, sky, room } = SETUPS[theme.light];
    const { bg } = resolveTokens(theme);
    this.#key.color.set(key.color);
    this.#key.intensity = key.power;
    this.#key.position.set(...key.position);
    this.#rim.color.set(theme.accent2).lerp(WHITE, rim.whiteness);
    this.#rim.intensity = rim.power;
    this.#rim.position.set(...rim.position);
    this.#bounce.color.set(theme.accent);
    this.#bounce.intensity = bounce;
    this.#sky.color.set(bg).lerp(WHITE, 0.6);
    this.#sky.groundColor.set(bg);
    this.#sky.intensity = sky;
    return room;
  }
}
