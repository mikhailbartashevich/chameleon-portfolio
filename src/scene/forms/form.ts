import type { Frame, View } from "../frame.ts";

/**
 * A form is one arrangement of the beads. All forms use the same number of beads,
 * so any form can turn into any other. To add one, write a file like the others and list it in index.ts.
 */
export interface Form {
  readonly build: (count: number) => Float32Array;
  /** Size the form needs around `center`, in its own units. */
  readonly extent: { readonly width: number; readonly height: number };
  readonly center?: number;
  /** Rotation around x, y and z. */
  readonly pose: (frame: Frame) => readonly [number, number, number];
  /** Height of the slow swell that passes through the beads. */
  readonly swell: number;
  readonly reactsToPointer: boolean;
  /** Set by forms that stream past the camera. */
  readonly flies?: boolean;
  /** Set by forms that cover the screen. They ignore the perch and stretch to the view. */
  readonly stretch?: (view: View) => {
    readonly x: number;
    readonly y: number;
    readonly bead: number;
  };
  /** How it gives the screen back: in the order it came, or the other way round. */
  readonly opens?: "forward" | "backward";
}
