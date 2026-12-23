/** Small OKLCH toolkit. Every palette passes through it, so no theme can produce unreadable text. */

type RGB = [number, number, number];
export type OKLCH = [lightness: number, chroma: number, hue: number];

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);

export function hexToRgb(hex: string): RGB {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function rgbToHex(rgb: RGB): string {
  return `#${rgb
    .map((c) =>
      Math.round(clamp(c) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

export function hexToOklch(hex: string): OKLCH {
  const [r, g, b] = hexToRgb(hex).map(toLinear) as RGB;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [L, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360];
}

function oklchToRgb([L, C, H]: OKLCH): RGB {
  const a = C * Math.cos((H * Math.PI) / 180);
  const b = C * Math.sin((H * Math.PI) / 180);
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    toGamma(Math.max(0, 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s)),
    toGamma(Math.max(0, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s)),
    toGamma(Math.max(0, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s)),
  ];
}

/** Converts to sRGB, lowering chroma until the color fits the gamut. */
export function oklch(L: number, C: number, H: number): string {
  let chroma = C;
  let rgb = oklchToRgb([L, chroma, H]);
  while (chroma > 0 && rgb.some((c) => c > 1.001)) {
    chroma = Math.max(0, chroma - 0.01);
    rgb = oklchToRgb([L, chroma, H]);
  }
  return rgbToHex(rgb);
}

export function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(toLinear) as RGB;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

export function mix(a: string, b: string, amount: number): string {
  const [x, y] = [hexToRgb(a), hexToRgb(b)];
  return rgbToHex(x.map((c, i) => c + ((y[i] ?? c) - c) * amount) as RGB);
}

/** Moves the lightness of `fg` away from `bg` until the ratio holds, keeping the hue. */
export function readable(fg: string, bg: string, ratio: number): string {
  if (contrast(fg, bg) >= ratio) return fg;
  const target = contrast("#ffffff", bg) >= contrast("#000000", bg) ? 1 : 0;
  const [L, C, H] = hexToOklch(fg);
  for (let step = 1; step <= 20; step++) {
    const t = step / 20;
    const candidate = oklch(L + (target - L) * t, C * (1 - t * 0.6), H);
    if (contrast(candidate, bg) >= ratio) return candidate;
  }
  return target ? "#ffffff" : "#000000";
}

/** A mid-tone background leaves no room for secondary text. Pushes it lighter or darker until it does. */
export function ground(bg: string): string {
  const best = (hex: string) => Math.max(contrast(hex, "#ffffff"), contrast(hex, "#000000"));
  const target = contrast(bg, "#ffffff") >= contrast(bg, "#000000") ? 0 : 1;
  const [L, C, H] = hexToOklch(bg);
  for (let step = 0; step <= 20; step++) {
    const candidate = step === 0 ? bg : oklch(L + ((target - L) * step) / 20, C, H);
    if (best(candidate) >= 7.5) return candidate;
  }
  return target ? "#ffffff" : "#000000";
}
