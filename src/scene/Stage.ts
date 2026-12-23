import {
  Group,
  NeutralToneMapping,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import type { Theme } from "../../shared/page/spec.ts";
import { BeadCloud } from "./beads/BeadCloud.ts";
import type { Surroundings } from "./beads/BeadCloud.ts";
import type { Subject } from "./beads/Picture.ts";
import type { Form } from "./forms/form.ts";
import { forms } from "./forms/index.ts";
import type { FormName } from "./forms/index.ts";
import type { Frame, View } from "./frame.ts";
import { Creature } from "./rig/Creature.ts";
import type { Attention, Touch } from "./rig/Creature.ts";
import { Lighting } from "./rig/Lighting.ts";
import { Placement } from "./rig/Placement.ts";
import { Pointer } from "./rig/Pointer.ts";
import { Resolution } from "./rig/Resolution.ts";
import { ScrollMeter } from "./rig/ScrollMeter.ts";
import type { Range } from "./rig/Walker.ts";

export interface Cue extends Surroundings {
  form: FormName;
  /** The element the form sits in. CSS decides the composition, the scene follows. */
  perch: Element | null;
}

export interface StageOptions {
  /** No motion: changes are instant and nothing moves by itself. */
  calm: boolean;
  /** Fewer beads and pixels, for phones and modest machines. */
  light: boolean;
  audience: Audience;
}

/** What the scene tells the page. */
export interface Audience {
  /** The visitor did something to the chameleon that it has noticed. */
  onTouched: (touch: Touch) => void;
  /** Where its mouth is in the window on this frame, or null when it cannot be seen. */
  onMouth: (mouth: Mouth | null) => void;
}

/** A place in the window, in CSS pixels, and the size of one unit of the chameleon there. */
export interface Mouth {
  x: number;
  y: number;
  unit: number;
  /** -1 when it looks to the left, 1 to the right. */
  facing: -1 | 1;
}

const CAMERA = { fov: 26, distance: 14 };
const QUALITY = {
  full: { beads: 13_000, pixelRatio: 1.75 },
  light: { beads: 6_000, pixelRatio: 1.5 },
};
const PACE: Record<Theme["motion"], number> = { still: 0.35, gentle: 1, lively: 1.8 };
const LONGEST_STEP = 0.05;
/** The chameleon is there, eyes open, once most beads have landed. */
const PRESENT_AT = 0.82;
/** Where a branch goes on past the screen it may walk partly out of sight. A cut end stops it. */
const PAST = { edge: 0.8, end: 0.3 };
/** How a fast scroll moves the form: it tilts, and waves run through the beads. */
const RUSH = { tilt: 0.07, roll: 0.045 };

/** The whole 3D world behind two calls: `wear` a theme and `play` a cue. */
export class Stage {
  readonly #canvas: HTMLCanvasElement;
  readonly #calm: boolean;
  readonly #renderer: WebGLRenderer;
  readonly #scene = new Scene();
  readonly #camera = new PerspectiveCamera(CAMERA.fov);
  readonly #body = new Group();
  readonly #beads: BeadCloud;
  readonly #lighting = new Lighting();
  readonly #placement = new Placement(this.#body);
  readonly #pointer: Pointer;
  readonly #scroll: ScrollMeter;
  readonly #creature: Creature;
  readonly #audience: Audience;
  readonly #resolution: Resolution;
  readonly #life = new AbortController();
  #cue: Cue = { form: "chameleon", perch: null, branch: "both", fade: 0 };
  #theme: Theme | null = null;
  #time = 0;
  #lastFrame = 0;
  #request = 0;
  #attention: Attention = "free";

  constructor(canvas: HTMLCanvasElement, { calm, light, audience }: StageOptions) {
    const quality = light ? QUALITY.light : QUALITY.full;
    this.#canvas = canvas;
    this.#calm = calm;
    this.#audience = audience;
    this.#creature = new Creature(audience.onTouched);
    this.#renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.#renderer.toneMapping = NeutralToneMapping;
    this.#camera.position.z = CAMERA.distance;
    this.#resolution = new Resolution(quality.pixelRatio);
    this.#beads = new BeadCloud(quality.beads, this.#wake);
    this.#body.add(this.#beads.mesh, this.#creature.group);
    this.#scene.add(this.#body, this.#lighting.group);
    this.#scene.environment = this.#bakeReflections();

    const { signal } = this.#life;
    this.#pointer = new Pointer(signal, this.#wake);
    addEventListener("resize", this.#wake, { signal });
    this.#scroll = new ScrollMeter(signal, this.#wake);
    document.addEventListener("visibilitychange", this.#wake, { signal });
    // A canvas that lost its context is painted white over the page. Three.js restores the rest.
    canvas.addEventListener("webglcontextlost", () => (canvas.hidden = true), { signal });
    canvas.addEventListener("webglcontextrestored", this.#recover, { signal });
  }

  wear(theme: Theme): void {
    if (theme === this.#theme) return;
    this.#theme = theme;
    this.#beads.wear(theme);
    this.#scene.environmentIntensity = this.#lighting.wear(theme);
    this.#wake();
  }

  play(cue: Cue): void {
    this.#cue = cue;
    this.#beads.surround(cue);
    this.#beads.become(cue.form, this.#view());
    this.#wake();
  }

  /** Puts a project on the mosaic. */
  depict(subject: Subject): void {
    this.#beads.depict(subject);
  }

  /** Tells the chameleon whether it is in a conversation. */
  attend(attention: Attention): void {
    this.#attention = attention;
  }

  dispose(): void {
    this.#life.abort();
    cancelAnimationFrame(this.#request);
    this.#beads.dispose();
    this.#creature.dispose();
    this.#scene.environment?.dispose();
    this.#renderer.dispose();
  }

  #bakeReflections() {
    const generator = new PMREMGenerator(this.#renderer);
    const { texture } = generator.fromScene(new RoomEnvironment(), 0.04);
    generator.dispose();
    return texture;
  }

  #view(): View {
    const height = 2 * Math.tan((CAMERA.fov * Math.PI) / 360) * CAMERA.distance;
    const { clientWidth, clientHeight } = this.#canvas;
    return {
      width: (height * clientWidth) / clientHeight,
      height,
      distance: CAMERA.distance,
      unit: height / clientHeight,
    };
  }

  /** Asks for one frame. The loop stops by itself when nothing on screen moves. */
  readonly #wake = (): void => {
    if (this.#request || document.hidden) return;
    this.#request = requestAnimationFrame(this.#draw);
  };

  readonly #recover = (): void => {
    this.#canvas.hidden = false;
    this.#wake();
  };

  readonly #draw = (now: number): void => {
    this.#request = 0;
    if (!this.#theme) return;
    const frame = this.#nextFrame(now, this.#theme);
    const form: Form = forms[this.#cue.form];

    this.#placement.update(form, this.#cue.perch, frame);
    const pointer = this.#placement.toLocal(frame.pointer.x, frame.pointer.y, frame.view);
    const visible = this.#placement.isVisible(form, frame.view);
    const present = visible && this.#cue.form === "chameleon" && this.#beads.progress > PRESENT_AT;
    this.#creature.update(frame, pointer, {
      range: present ? this.#range() : null,
      attention: this.#attention,
    });
    this.#creature.nuzzle(this.#body, frame.time);
    this.#body.rotation.x += frame.rush * RUSH.tilt;
    this.#body.rotation.z += frame.rush * RUSH.roll;
    this.#beads.update(frame, pointer, this.#creature.state);
    this.#report(present, frame.view);
    this.#resize();
    if (visible) this.#renderer.render(this.#scene, this.#camera);
    else this.#renderer.clear();
    const unfinished = this.#beads.busy || this.#placement.travelling;
    if (unfinished || (visible && !this.#calm)) this.#wake();
  };

  /** How far the ground lets the chameleon walk. */
  #range(): Range {
    const { branch } = this.#cue;
    const room = Math.max(0, this.#placement.room);
    // Without a branch the perch itself is the ground, such as the top of a headline.
    if (branch === "none") return { min: -room, max: room };
    const [open, cut] = [room + PAST.edge, Math.min(room, PAST.end)];
    return { min: branch === "right" ? -cut : -open, max: branch === "left" ? cut : open };
  }

  #report(present: boolean, view: View): void {
    const { mouth, touching } = this.#creature;
    this.#audience.onMouth(
      present ? { ...this.#placement.toWindow(mouth, view), facing: mouth.facing } : null,
    );
    document.documentElement.toggleAttribute("data-petting", touching);
  }

  #nextFrame(now: number, theme: Theme): Frame {
    const elapsed = (now - this.#lastFrame) / 1000;
    this.#lastFrame = now;
    this.#resolution.observe(elapsed);
    const step = Math.min(elapsed, LONGEST_STEP);
    if (!this.#calm) this.#time += step * PACE[theme.motion];
    const view = this.#view();
    const { screens, speed } = this.#scroll.read(this.#calm ? Infinity : step);
    return {
      step: this.#calm ? Infinity : step,
      time: this.#time,
      scroll: screens,
      rush: speed,
      view,
      pointer: this.#pointer.read(view),
    };
  }

  #resize(): void {
    this.#renderer.setPixelRatio(this.#resolution.ratio);
    const { clientWidth, clientHeight } = this.#canvas;
    this.#renderer.setSize(clientWidth, clientHeight, false);
    this.#camera.aspect = clientWidth / clientHeight;
    this.#camera.updateProjectionMatrix();
  }
}
