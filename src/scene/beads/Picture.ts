import { CanvasTexture, SRGBColorSpace, Texture } from "three";
import type { IUniform } from "three";

/** What a mosaic shows. Something without an icon gets its first letter. */
export interface Subject {
  readonly name: string;
  readonly icon?: string | undefined;
}

const SECONDS = 0.9;
const EDGE = 256;
const LETTER = { size: 190, corner: 56 };

/** Every picture is drawn first: that gives all of them one size, vector files included. */
function draw(paint: (pen: CanvasRenderingContext2D) => void): Texture {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = EDGE;
  const pen = canvas.getContext("2d");
  if (pen) paint(pen);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** A letter in the type and the colors of the page. */
const drawLetter = (name: string): Texture =>
  draw((pen) => {
    const letter = name.slice(0, 1);
    const style = getComputedStyle(document.documentElement);
    pen.fillStyle = style.getPropertyValue("--accent");
    pen.beginPath();
    pen.roundRect(0, 0, EDGE, EDGE, LETTER.corner);
    pen.fill();
    pen.fillStyle = style.getPropertyValue("--on-accent");
    pen.font = `700 ${LETTER.size}px ${style.getPropertyValue("--display")}`;
    pen.textAlign = "center";
    const { actualBoundingBoxAscent: up, actualBoundingBoxDescent: down } = pen.measureText(letter);
    pen.fillText(letter, EDGE / 2, (EDGE + up - down) / 2);
  });

async function drawIcon(url: string): Promise<Texture> {
  const image = new Image(EDGE, EDGE);
  image.src = url;
  await image.decode();
  return draw((pen) => pen.drawImage(image, 0, 0, EDGE, EDGE));
}

/** The picture on the beads. A new one travels over them from corner to corner. */
export class Picture {
  readonly uniforms: {
    uPicture: IUniform<Texture>;
    uOldPicture: IUniform<Texture>;
    uPictureSweep: IUniform<number>;
  };
  readonly #wake: () => void;
  #wanted = "";

  constructor(wake: () => void) {
    this.#wake = wake;
    const blank = new Texture();
    this.uniforms = {
      uPicture: { value: blank },
      uOldPicture: { value: blank },
      uPictureSweep: { value: 1 },
    };
  }

  get changing(): boolean {
    return this.uniforms.uPictureSweep.value < 1;
  }

  async show({ name, icon }: Subject): Promise<void> {
    if (name === this.#wanted) return;
    this.#wanted = name;
    // An icon that does not load is no reason to show nothing.
    const texture = icon ? await drawIcon(icon).catch(() => drawLetter(name)) : drawLetter(name);
    if (name === this.#wanted) this.#replace(texture);
    else texture.dispose();
  }

  /** The next page has other colors, so its letters are drawn again. */
  forget(): void {
    this.#wanted = "";
  }

  update(step: number): void {
    const { uPictureSweep } = this.uniforms;
    uPictureSweep.value = Math.min(1, uPictureSweep.value + step / SECONDS);
  }

  dispose(): void {
    this.uniforms.uPicture.value.dispose();
    this.uniforms.uOldPicture.value.dispose();
  }

  #replace(texture: Texture): void {
    const { uPicture, uOldPicture, uPictureSweep } = this.uniforms;
    if (uOldPicture.value !== uPicture.value) uOldPicture.value.dispose();
    uOldPicture.value = uPicture.value;
    uPicture.value = texture;
    uPictureSweep.value = 0;
    this.#wake();
  }
}
