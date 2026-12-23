import { MOSAIC } from "../forms/mosaic.ts";
import { TUNNEL } from "../forms/tunnel.ts";
import { GAIT } from "../rig/gait.ts";
import { JOINTS, restLine } from "../rig/Tail.ts";

/** A number as GLSL wants it, always with a point. */
const float = (value: number) => value.toFixed(4);

/**
 * Patches for MeshPhysicalMaterial. Each bead flies from one form to the next, takes its color from
 * the markings on the skin, and is then lit by the standard Three.js lighting.
 */

const declarations = /* glsl */ `
attribute vec3 aFromPosition; attribute vec3 aFromNormal; attribute vec3 aFromInfo;
attribute vec3 aToPosition; attribute vec3 aToNormal; attribute vec3 aToInfo;
attribute float aSeed;
uniform float uMorph, uTime, uSweep, uSwell, uFlight, uTravel, uBeadScale, uPointerPull, uPleasure, uPattern, uOldPattern;
uniform vec3 uTail[${JOINTS}];
const vec2 tailRest[${JOINTS}] = vec2[${JOINTS}](${restLine.map(({ x, y }) => `vec2(${float(x)}, ${float(y)})`).join(", ")});
uniform vec4 uGait;
uniform float uLead, uPictured, uPictureSweep;
uniform sampler2D uPicture, uOldPicture;
uniform vec2 uPointer, uBranch;
uniform vec3 uAccent, uAccent2, uDeep, uOldAccent, uOldAccent2, uOldDeep, uWood;
varying vec3 vBeadColor;
varying float vWood;
`;

const markings = /* glsl */ `
float skinNoise(vec3 p) {
  return sin(p.x * 2.1 + sin(p.y * 1.7) * 1.4) * 0.5 + sin(p.y * 2.7 - p.z * 2.3 + p.x) * 0.5;
}

// Share of the second accent. Kinds follow the PATTERN table in material.ts.
float marking(float kind, vec3 p, float order) {
  if (kind < 0.5) return smoothstep(-0.12, 0.12, sin(p.x * 6.4 + p.y * 1.6 + skinNoise(p) * 1.1) - 0.1);
  if (kind < 1.5) return smoothstep(0.5, 0.62, sin(p.x * 7.0 + p.y * 2.0) * sin(p.y * 7.0 - p.x * 1.5 + p.z * 3.0) + 0.35);
  if (kind < 2.5) return smoothstep(0.1, 0.9, order + p.y * 0.12);
  return smoothstep(0.2, 1.2, skinNoise(p)) * 0.35;
}

vec3 skinColor(vec3 first, vec3 second, vec3 deep, float kind, vec3 p, float order) {
  float darkScale = smoothstep(0.72, 1.0, fract(aSeed * 17.0)) * 0.55;
  return mix(mix(first, second, marking(kind, p, order)), deep, darkScale);
}
`;

const flight = /* glsl */ `
float order = aToInfo.y;
float lead = uLead > 0.5 ? aFromInfo.y : uLead < -0.5 ? 1.0 - aFromInfo.y : order;
float t = clamp(uMorph * 1.9 - lead * 0.6 - aSeed * 0.3, 0.0, 1.0);
t = t * t * (3.0 - 2.0 * t);
float airborne = sin(t * 3.14159265);
vec3 drift = vec3(sin(aSeed * 91.0), cos(aSeed * 57.0), sin(aSeed * 133.0)) * airborne;

vec3 home = mix(aFromPosition, aToPosition, t);
vec3 beadCenter = home + drift * 0.55;
vec3 beadNormal = normalize(mix(aFromNormal, aToNormal, t) + drift * 0.6 + 1e-4);
float beadSize = mix(aFromInfo.x, aToInfo.x, t) * uBeadScale;

float part = t < 0.5 ? aFromInfo.z : aToInfo.z;
float wood = step(0.5, part) * step(part, 1.5);
float dark = step(1.5, part) * step(part, 2.5);
float onBranch = smoothstep(uBranch.x, uBranch.x + 0.7, home.x) * (1.0 - smoothstep(uBranch.y - 0.7, uBranch.y, home.x));
beadSize *= mix(1.0, onBranch, wood);
`;

/** Walking, turning and bending the tail. Everything but the branch takes part. */
const gait = /* glsl */ `
float stride = uGait.w;
if (part > 2.5 && part < 6.5) {
  // Diagonal legs move together, the hind one a little later.
  float leg = part - 3.0;
  float offset = leg < 0.5 ? 0.0 : leg < 1.5 ? 0.5 : leg < 2.5 ? 0.55 : 0.05;
  float cycle = fract(uGait.z + offset);
  float raised = max(0.0, cycle - ${float(GAIT.planted)}) / ${float(1 - GAIT.planted)};
  float reach = raised > 0.0 ? mix(1.0, -1.0, smoothstep(0.0, 1.0, raised)) : mix(-1.0, 1.0, cycle / ${float(GAIT.planted)});
  float low = (1.0 - smoothstep(-0.7, 0.1, home.y)) * stride;
  beadCenter += vec3(reach * ${float(GAIT.reach)}, sin(raised * 3.14159265) * ${float(GAIT.lift)}, 0.0) * low;
}
if (part > 6.5 && part < 8.5) {
  // The bead keeps its place around the middle line of the tail, wherever that line goes.
  float joint = clamp(part - 7.0, 0.0, 1.0) * ${float(JOINTS - 1)};
  int near = min(int(joint), ${JOINTS - 2});
  float beyond = joint - float(near);
  vec2 rest = mix(tailRest[near], tailRest[near + 1], beyond);
  vec3 bent = mix(uTail[near], uTail[near + 1], beyond);
  mat2 bend = mat2(cos(bent.z), sin(bent.z), -sin(bent.z), cos(bent.z));
  beadCenter.xy = bent.xy + bend * (beadCenter.xy - rest);
  beadNormal.xy = bend * beadNormal.xy;
}
if (wood < 0.5) {
  mat2 turn = mat2(cos(uGait.y), -sin(uGait.y), sin(uGait.y), cos(uGait.y));
  beadCenter.x -= ${float(GAIT.pivot)};
  beadCenter.xz = turn * beadCenter.xz;
  beadNormal.xz = turn * beadNormal.xz;
  beadCenter.x += ${float(GAIT.pivot)} + uGait.x;
  beadCenter.y += sin(uGait.y) * ${float(GAIT.hop)} + sin(uGait.z * 12.5663706) * ${float(GAIT.bob)} * stride * smoothstep(-0.8, 0.0, home.y);
}
`;

/** Beads that leave the tunnel in front come back at its far end. */
const tunnelRide = /* glsl */ `
float depth = mod(beadCenter.z - (${float(TUNNEL.far)}) + uTravel, ${float(TUNNEL.length)}) + (${float(TUNNEL.far)});
beadCenter.z = mix(beadCenter.z, depth, uFlight);
beadSize *= mix(1.0, smoothstep(${float(TUNNEL.far)}, ${float(TUNNEL.far + 5)}, depth), uFlight);
`;

const life = /* glsl */ `
vec2 toPointer = beadCenter.xy - uPointer;
float touched = exp(-dot(toPointer, toPointer) * 7.0) * uPointerPull;
float breath = sin(uTime * 1.5 - order * 7.0) * 0.007 * (1.0 - wood);
// Pleasure runs over the skin in rings, away from the hand.
float ring = smoothstep(0.35, 1.0, sin(length(toPointer) * 5.0 - uTime * 7.0)) * uPleasure * (1.0 - wood);
beadCenter += beadNormal * (touched * 0.13 + breath + ring * 0.05);
beadCenter += vec3(0.0, 1.0, 0.35) * sin(home.x * 0.9 + uTime * 0.7) * cos(home.z * 0.8 + home.y * 0.6 - uTime * 0.5) * uSwell;
beadSize *= 1.0 + touched * 0.3;
`;

/** On a mosaic the picture covers the skin. Beads jump a little when a new one passes. */
const picture = /* glsl */ `
vec2 spot = home.xy / ${float(MOSAIC.size)} + 0.5;
float arrived = smoothstep(0.0, 0.2, uPictureSweep * 1.2 - order - aSeed * 0.08);
vec4 shown = mix(texture2D(uOldPicture, spot), texture2D(uPicture, spot), arrived) * uPictured;
// The mosaic takes the outline of the picture.
beadSize *= mix(1.0, smoothstep(0.2, 0.8, shown.a), uPictured);
beadCenter += beadNormal * sin(arrived * 3.14159265) * 0.22 * uPictured;
`;

const color = /* glsl */ `
float changed = smoothstep(0.0, 0.16, uSweep * 1.2 - order - aSeed * 0.05);
float changing = 1.0 - abs(changed * 2.0 - 1.0);
vec3 skin = mix(
  skinColor(uOldAccent, uOldAccent2, uOldDeep, uOldPattern, home, order),
  skinColor(uAccent, uAccent2, uDeep, uPattern, home, order),
  changed
);
skin += changing * 0.25;
skin = mix(skin, uAccent2 * 1.1, touched * 0.6);
skin = mix(skin, shown.rgb / max(shown.a, 0.01), shown.a);
skin = mix(skin, mix(uAccent2, vec3(1.0), 0.45), ring * 0.75);
skin *= 0.86 + 0.28 * fract(aSeed * 43.0);
skin = mix(skin, uDeep * 0.05, dark);
if (part > 8.5) skin = part < 9.5 ? mix(uAccent2, vec3(1.0), 0.4) : vec3(1.0);
vec3 bark = uWood * (0.8 + 0.4 * fract(aSeed * 29.0));
float underside = mix(0.62, 1.0, smoothstep(-0.9, 0.5, beadNormal.y));
vBeadColor = mix(skin, bark, wood) * underside;
vWood = wood;
`;

const orientation = /* glsl */ `
vec3 reference = abs(beadNormal.y) < 0.98 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
vec3 beadTangent = normalize(cross(reference, beadNormal));
mat3 beadBasis = mat3(beadTangent, cross(beadNormal, beadTangent), beadNormal);
vec3 objectNormal = beadBasis * normal;
`;

type Patch = readonly [chunk: string, code: string];
const after = (chunk: string, code: string): Patch => [chunk, `#include <${chunk}>\n${code}`];

export const vertexPatches: readonly Patch[] = [
  after("common", declarations + markings),
  ["beginnormal_vertex", flight + gait + tunnelRide + life + picture + color + orientation],
  ["begin_vertex", "vec3 transformed = beadCenter + beadBasis * (position * beadSize);"],
];

export const fragmentPatches: readonly Patch[] = [
  after(
    "common",
    "uniform float uFade; uniform vec3 uPageColor; varying vec3 vBeadColor; varying float vWood;",
  ),
  ["color_fragment", "diffuseColor.rgb = vBeadColor;"],
  ["roughnessmap_fragment", "float roughnessFactor = mix(roughness, 0.95, vWood);"],
  ["metalnessmap_fragment", "float metalnessFactor = metalness * (1.0 - vWood);"],
  // Last, after tone mapping, so a faded form lands exactly on the page color.
  ["dithering_fragment", "gl_FragColor.rgb = mix(gl_FragColor.rgb, uPageColor, uFade);"],
];

export const patch = (source: string, patches: readonly Patch[]): string =>
  patches.reduce(
    (code, [chunk, replacement]) => code.replace(`#include <${chunk}>`, replacement),
    source,
  );
