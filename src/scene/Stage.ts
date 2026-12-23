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
import { forms } from "./forms/index.ts";
import type { FormName } from "./forms/index.ts";
import type { Frame, View } from "./frame.ts";
import { Eyes } from "./rig/Eyes.ts";
import { MOUTH } from "./forms/chameleon.ts";
import { Lighting } from "./rig/Lighting.ts";
import { Petting } from "./rig/Petting.ts";
import { Placement } from "./rig/Placement.ts";
import { Pointer } from "./rig/Pointer.ts";
import { Resolution } from "./rig/Resolution.ts";
import { ScrollMeter } from "./rig/ScrollMeter.ts";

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
  /** The chameleon has been petted and liked it. */
  onPetted: () => void;
  /** Where its mouth is in the window on this frame, or null when it cannot be seen. */
  onMouth: (mouth: Mouth | null) => void;
}

/** A place in the window, in CSS pixels, and the size of one unit of the chameleon there. */
export interface Mouth {
  x: number;
  y: number;
  unit: number;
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
/** How it leans into the hand. */
const PURR = { speed: 11, angle: 0.022, lean: 0.07 };

/** The whole 3D world behind two calls: `wear` a theme and `play` a cue. */
export class Stage {
  readonly #canvas: HTMLCanvasElement;
  readonly #calm: boolean;
  readonly #renderer: WebGLRenderer;
  readonly #scene = new Scene();
  readonly #camera = new PerspectiveCamera(CAMERA.fov);
  readonly #body = new Group();
  readonly #beads: BeadCloud;
  readonly #eyes = new Eyes();
  readonly #lighting = new Lighting();
  readonly #placement = new Placement(this.#body);
  readonly #pointer: Pointer;
  readonly #scroll: ScrollMeter;
  readonly #petting: Petting;
  readonly #audience: Audience;
  readonly #resolution: Resolution;
  readonly #life = new AbortController();
  #cue: Cue = { form: "chameleon", perch: null, branch: "both", fade: 0 };
  #theme: Theme | null = null;
  #time = 0;
  #lastFrame = 0;
  #request = 0;

  constructor(canvas: HTMLCanvasElement, { calm, light, audience }: StageOptions) {
    const quality = light ? QUALITY.light : QUALITY.full;
    this.#canvas = canvas;
    this.#calm = calm;
    this.#audience = audience;
    this.#petting = new Petting(audience.onPetted);
    this.#renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.#renderer.toneMapping = NeutralToneMapping;
    this.#camera.position.z = CAMERA.distance;
    this.#resolution = new Resolution(quality.pixelRatio);
    this.#beads = new BeadCloud(quality.beads);
    this.#body.add(this.#beads.mesh, this.#eyes.group);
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

  dispose(): void {
    this.#life.abort();
    cancelAnimationFrame(this.#request);
    this.#beads.dispose();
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
    return { width: (height * clientWidth) / clientHeight, height, unit: height / clientHeight };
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
    const form = forms[this.#cue.form];

    this.#placement.update(form, this.#cue.perch, frame);
    const pointer = this.#placement.toLocal(frame.pointer.x, frame.pointer.y);
    const visible = this.#placement.isVisible(form, frame.view);
    const present = visible && this.#cue.form === "chameleon" && this.#beads.progress > PRESENT_AT;
    this.#petting.update(frame, frame.pointer, present ? pointer : null);
    this.#nuzzle(frame.time);
    this.#beads.update(frame, pointer, this.#petting.pleasure);
    this.#eyes.update(frame, pointer, present, this.#petting.pleasure);

    this.#audience.onMouth(present ? this.#placement.toWindow(MOUTH, frame.view) : null);
    document.documentElement.toggleAttribute("data-petting", this.#petting.touching);
    this.#resize();
    if (visible) this.#renderer.render(this.#scene, this.#camera);
    else this.#renderer.clear();
    const unfinished = this.#beads.busy || this.#placement.travelling;
    if (unfinished || (visible && !this.#calm)) this.#wake();
  };

  #nuzzle(time: number): void {
    const { pleasure } = this.#petting;
    this.#body.rotation.z += Math.sin(time * PURR.speed) * PURR.angle * pleasure;
    this.#body.rotation.x += PURR.lean * pleasure;
  }

  #nextFrame(now: number, theme: Theme): Frame {
    const elapsed = (now - this.#lastFrame) / 1000;
    this.#lastFrame = now;
    this.#resolution.observe(elapsed);
    const step = Math.min(elapsed, LONGEST_STEP);
    if (!this.#calm) this.#time += step * PACE[theme.motion];
    const view = this.#view();
    return {
      step: this.#calm ? Infinity : step,
      time: this.#time,
      scroll: this.#scroll.screens,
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
