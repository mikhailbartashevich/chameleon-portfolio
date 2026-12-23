import { InstancedBufferAttribute, InstancedBufferGeometry, Mesh } from "three";
import type { Theme } from "../../../shared/page/spec.ts";
import type { Form } from "../forms/form.ts";
import { forms } from "../forms/index.ts";
import type { FormName } from "../forms/index.ts";
import type { Frame, View } from "../frame.ts";
import { clamp, Eased } from "../math.ts";
import type { BodyState } from "../rig/Creature.ts";
import { beadGeometries } from "./geometries.ts";
import { MorphBuffers } from "./MorphBuffers.ts";
import { Picture } from "./Picture.ts";
import type { Subject } from "./Picture.ts";
import { SkinMaterial } from "./SkinMaterial.ts";

const MORPH_SECONDS = 1.35;
/** Beads shrink to this size before they change shape, then grow back. */
const SMALLEST = 0.12;
const SHRINK_PER_SECOND = 6;
const GROW_PER_SECOND = 3;
const LEAD = { forward: 1, backward: -1 };
/** Distance covered in the tunnel. */
const FLIGHT = { perSecond: 0.8, perScreen: 7 };
/** Where the branch starts and ends. An end past the edge of the screen is never seen. */
const [OUT, CUT] = [17, 3.2];
const BRANCHES = {
  both: { left: -OUT, right: OUT },
  left: { left: -OUT, right: CUT },
  right: { left: -CUT, right: OUT },
  none: { left: 0, right: 0 },
};

export interface Surroundings {
  /** The side on which the branch goes on. */
  branch: keyof typeof BRANCHES;
  /** 0 is solid, 1 is the color of the page. */
  fade: number;
}

/** Deterministic noise from 0 to 1, one value per bead. */
const seedOf = (index: number) => Math.abs((Math.sin(index * 12.9898) * 43758.5453) % 1);

/** Thousands of beads that hold a form, wear a theme and can change both at any moment. */
export class BeadCloud {
  readonly mesh: Mesh<InstancedBufferGeometry, SkinMaterial>;
  readonly #count: number;
  readonly #seeds: InstancedBufferAttribute;
  readonly #buffers: MorphBuffers;
  readonly #arrangements = new Map<FormName, Float32Array>();
  readonly #swell = new Eased(0, 5);
  readonly #pull = new Eased(0, 4);
  readonly #flight = new Eased(0, 4);
  readonly #fade = new Eased(0, 3);
  readonly #pictured = new Eased(0, 5);
  readonly #picture: Picture;
  readonly #branchLeft = new Eased(-OUT, 3);
  readonly #branchRight = new Eased(OUT, 3);
  #form: FormName = "chameleon";
  #shape: Theme["bead"] | null = null;
  #nextShape: Theme["bead"] = "scales";

  constructor(count: number, wake: () => void) {
    this.#picture = new Picture(wake);
    this.#count = count;
    this.#seeds = new InstancedBufferAttribute(
      Float32Array.from({ length: count }, (_, i) => seedOf(i)),
      1,
    );
    this.#buffers = new MorphBuffers(this.#arrangement(this.#form), this.#seeds.array);
    this.mesh = new Mesh(new InstancedBufferGeometry(), new SkinMaterial(this.#picture));
    // The bounds of a single bead say nothing about where the shader puts it.
    this.mesh.frustumCulled = false;
  }

  /** How far the current morph has come, from 0 to 1. */
  get progress(): number {
    return this.mesh.material.uniforms.uMorph.value;
  }

  get busy(): boolean {
    return (
      this.progress < 1 ||
      this.mesh.material.changing ||
      this.#picture.changing ||
      !this.#pictured.settled ||
      this.#shape !== this.#nextShape ||
      this.mesh.material.uniforms.uBeadScale.value < 1
    );
  }

  wear(theme: Theme): void {
    this.mesh.material.wear(theme);
    this.#nextShape = theme.bead;
    this.#picture.forget();
  }

  become(form: FormName, view: View): void {
    if (form === this.#form) return;
    const { opens } = forms[this.#form] as Form;
    this.mesh.material.uniforms.uLead.value = opens ? LEAD[opens] : 0;
    this.#form = form;
    this.#buffers.retarget(this.#arrangement(form), this.progress, forms[form].stretch?.(view));
    this.mesh.material.uniforms.uMorph.value = 0;
  }

  /** What the beads show while they are a mosaic. */
  depict(subject: Subject): void {
    void this.#picture.show(subject);
  }

  surround({ branch, fade }: Surroundings): void {
    const { left, right } = BRANCHES[branch];
    this.#branchLeft.target = left;
    this.#branchRight.target = right;
    this.#fade.target = fade;
    // While another form is on screen there is no branch to see, so it can change at once.
    if (this.#form !== "chameleon")
      for (const end of [this.#branchLeft, this.#branchRight]) end.value = end.target;
  }

  /** The pointer is given in the coordinates of the mesh. */
  update(
    { step, time, scroll, rush, pointer }: Frame,
    localPointer: { x: number; y: number },
    { gait, tail, pleasure }: BodyState,
  ): void {
    const { material } = this.mesh;
    const u = material.uniforms;
    const form: Form = forms[this.#form];
    // A fast scroll stirs up whatever can swell.
    this.#swell.target = form.swell * (1 + Math.abs(rush) * 1.5);
    this.#flight.target = form.flies ? 1 : 0;
    this.#pull.target = form.reactsToPointer && pointer.active ? 1 : 0;

    material.update(step);
    this.#picture.update(step);
    this.#pictured.target = this.#form === "mosaic" ? 1 : 0;
    u.uPictured.value = this.#pictured.step(step);
    u.uTime.value = time;
    u.uMorph.value = Math.min(1, u.uMorph.value + step / MORPH_SECONDS);
    u.uFlight.value = this.#flight.step(step);
    u.uTravel.value = time * FLIGHT.perSecond + scroll * FLIGHT.perScreen;
    u.uSwell.value = this.#swell.step(step);
    u.uFade.value = this.#fade.step(step);
    u.uPointerPull.value = this.#pull.step(step);
    u.uPleasure.value = pleasure;
    u.uGait.value.set(gait.x, gait.angle, gait.phase, gait.stride);
    u.uTail.value = tail;
    u.uPointer.value.set(localPointer.x, localPointer.y);
    u.uBranch.value.set(this.#branchLeft.step(step), this.#branchRight.step(step));
    this.#updateShape(step);
  }

  dispose(): void {
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.#picture.dispose();
  }

  #arrangement(form: FormName): Float32Array {
    const known = this.#arrangements.get(form);
    if (known) return known;
    const built = forms[form].build(this.#count);
    this.#arrangements.set(form, built);
    return built;
  }

  #updateShape(step: number): void {
    const scale = this.mesh.material.uniforms.uBeadScale;
    const waiting = this.#shape !== this.#nextShape;
    scale.value = clamp(
      scale.value + step * (waiting ? -SHRINK_PER_SECOND : GROW_PER_SECOND),
      SMALLEST,
      1,
    );
    if (waiting && scale.value <= SMALLEST) this.#swapShape();
    if (step === Infinity) scale.value = 1;
  }

  #swapShape(): void {
    this.#shape = this.#nextShape;
    const bead = beadGeometries[this.#shape]();
    const geometry = new InstancedBufferGeometry();
    geometry.index = bead.index;
    geometry.setAttribute("position", bead.getAttribute("position"));
    geometry.setAttribute("normal", bead.getAttribute("normal"));
    geometry.setAttribute("aSeed", this.#seeds);
    geometry.instanceCount = this.#count;
    this.#buffers.attachTo(geometry);
    this.mesh.geometry.dispose();
    this.mesh.geometry = geometry;
  }
}
