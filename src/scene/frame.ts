/** Everything that changes from one frame to the next, computed once and passed down. */
export interface Frame {
  /** Seconds to animate by. Infinite when motion is off, so every transition lands at once. */
  readonly step: number;
  /** Clock for idle movement. Stands still when motion is off. */
  readonly time: number;
  /** Distance scrolled, in screens. */
  readonly scroll: number;
  /** Speed of the scroll, in screens per second, smoothed. */
  readonly rush: number;
  readonly view: View;
  readonly pointer: PointerState;
}

/** The visible plane at the depth of the form, in world units. */
export interface View {
  readonly width: number;
  readonly height: number;
  /** From the camera to that plane. */
  readonly distance: number;
  /** World units per CSS pixel. */
  readonly unit: number;
}

export interface PointerState {
  /** World coordinates on the plane of the form. */
  readonly x: number;
  readonly y: number;
  /** From -1 to 1 across the window. */
  readonly ndcX: number;
  readonly ndcY: number;
  /** False until a mouse has moved, and while no finger touches the screen. */
  readonly active: boolean;
  /** Presses so far that were not meant for a control on the page. */
  readonly taps: number;
}
