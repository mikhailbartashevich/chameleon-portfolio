import type { Brief } from "../../shared/page/spec.ts";

export type Visitor = Pick<Brief, "hour" | "weekday" | "scheme" | "device" | "calm">;

const matches = (query: string) => matchMedia(query).matches;

function readDevice(): Visitor["device"] {
  if (matches("(max-width: 640px)")) return "phone";
  return matches("(max-width: 1024px)") ? "tablet" : "desktop";
}

/** Everything the composer learns about a visitor besides the vibe. Nothing is stored. */
export function readVisitor(): Visitor {
  const now = new Date();
  return {
    hour: now.getHours(),
    weekday: now.toLocaleDateString("en-US", { weekday: "long" }) as Visitor["weekday"],
    scheme: matches("(prefers-color-scheme: dark)") ? "dark" : "light",
    device: readDevice(),
    calm: matches("(prefers-reduced-motion: reduce)"),
  };
}

function partOfDay(hour: number): string {
  if (hour < 5) return "night";
  if (hour < 12) return "morning";
  return hour < 18 ? "afternoon" : "evening";
}

export const describeVisitor = ({ weekday, hour, scheme, device }: Visitor): string =>
  `${weekday} ${partOfDay(hour)}, ${scheme} mode, ${device}`;
