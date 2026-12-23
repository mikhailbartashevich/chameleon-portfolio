import { Color, MeshPhysicalMaterial, Vector2, Vector3, Vector4 } from "three";
import type { IUniform } from "three";
import type { Theme } from "../../../shared/page/spec.ts";
import { hexToRgb, mix } from "../../../shared/theme/color.ts";
import { resolveTokens } from "../../../shared/theme/tokens.ts";
import { JOINTS } from "../rig/Tail.ts";
import type { Picture } from "./Picture.ts";
import { fragmentPatches, patch, vertexPatches } from "./glsl.ts";

/**
 * Practically nothing, but not zero: Three.js compiles a new shader when a layer goes from zero to
 * something, and that would freeze the page in the middle of a change.
 */
const NONE = 1e-4;
const FINISH: Record<
  Theme["finish"],
  Pick<MeshPhysicalMaterial, "roughness" | "metalness" | "clearcoat" | "iridescence">
> = {
  matte: { roughness: 0.78, metalness: 0, clearcoat: NONE, iridescence: NONE },
  gloss: { roughness: 0.28, metalness: 0, clearcoat: 1, iridescence: NONE },
  metal: { roughness: 0.24, metalness: 0.95, clearcoat: NONE, iridescence: NONE },
  pearl: { roughness: 0.3, metalness: 0.25, clearcoat: 0.7, iridescence: 1 },
};
const PATTERN: Record<Theme["pattern"], number> = { bands: 0, spots: 1, fade: 2, plain: 3 };
const SWEEP_SECONDS = 1.1;

const uniform = <T>(value: T): IUniform<T> => ({ value });

/** The skin: how beads look, and how a new color travels along the body. */
export class SkinMaterial extends MeshPhysicalMaterial {
  readonly uniforms = {
    uMorph: uniform(1),
    uTime: uniform(0),
    uSwell: uniform(0),
    uFlight: uniform(0),
    uTravel: uniform(0),
    uBeadScale: uniform(0),
    uPointer: uniform(new Vector2()),
    uPointerPull: uniform(0),
    uPleasure: uniform(0),
    /** Distance walked, angle, phase and stride, see `Gait`. */
    uGait: uniform(new Vector4()),
    /** Place and turn of every joint, see `Tail`. */
    uTail: uniform(new Float32Array(JOINTS * 3)),
    /** Who goes first in a morph: 0 by the new form, 1 by the old one, -1 by the old one backwards. */
    uLead: uniform(0),
    /** How much of the skin is a picture. */
    uPictured: uniform(0),
    uBranch: uniform(new Vector2()),
    uFade: uniform(0),
    uPageColor: uniform(new Vector3()),
    uSweep: uniform(1),
    uPattern: uniform(0),
    uOldPattern: uniform(0),
    uAccent: uniform(new Color()),
    uAccent2: uniform(new Color()),
    uDeep: uniform(new Color()),
    uOldAccent: uniform(new Color()),
    uOldAccent2: uniform(new Color()),
    uOldDeep: uniform(new Color()),
    uWood: uniform(new Color()),
  };

  #worn = false;

  readonly #picture: Picture;

  constructor(picture: Picture) {
    super({
      ...FINISH.matte,
      iridescenceIOR: 1.6,
      iridescenceThicknessMinimum: 180,
      iridescenceThicknessMaximum: 520,
      clearcoatRoughness: 0.25,
    });
    this.#picture = picture;
  }

  override onBeforeCompile(shader: Parameters<MeshPhysicalMaterial["onBeforeCompile"]>[0]): void {
    Object.assign(shader.uniforms, this.uniforms, this.#picture.uniforms);
    shader.vertexShader = patch(shader.vertexShader, vertexPatches);
    shader.fragmentShader = patch(shader.fragmentShader, fragmentPatches);
  }

  get changing(): boolean {
    return this.uniforms.uSweep.value < 1;
  }

  wear(theme: Theme): void {
    const u = this.uniforms;
    const { bg, ink } = resolveTokens(theme);
    this.#keepOldColors();
    u.uPattern.value = PATTERN[theme.pattern];
    u.uAccent.value.set(theme.accent);
    u.uAccent2.value.set(theme.accent2);
    u.uDeep.value.set(mix(theme.accent, ink, 0.45));
    u.uWood.value.set(mix(ink, bg, 0.45));
    u.uPageColor.value.set(...hexToRgb(bg));
    // The very first skin is simply there.
    u.uSweep.value = this.#worn ? 0 : 1;
    this.#worn = true;
    this.setValues(FINISH[theme.finish]);
  }

  update(step: number): void {
    const { uSweep } = this.uniforms;
    uSweep.value = Math.min(1, uSweep.value + step / SWEEP_SECONDS);
  }

  /** Whatever is on screen becomes the old skin, even in the middle of a change. */
  #keepOldColors(): void {
    const u = this.uniforms;
    const progress = u.uSweep.value;
    u.uOldAccent.value.lerp(u.uAccent.value, progress);
    u.uOldAccent2.value.lerp(u.uAccent2.value, progress);
    u.uOldDeep.value.lerp(u.uDeep.value, progress);
    u.uOldPattern.value = u.uPattern.value;
  }
}
