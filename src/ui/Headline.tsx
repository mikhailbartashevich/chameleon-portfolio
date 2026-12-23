import type { CSSProperties } from "react";
import { RisingText } from "./RisingText.tsx";

const longestWord = (text: string) => Math.max(...text.split(" ").map((word) => word.length));

/** The main heading of a screen. CSS sets its size from the length, so any headline fills its box. */
export const Headline = ({ children }: { children: string }) => (
  <h1
    className="headline"
    tabIndex={-1}
    style={{ "--length": children.length, "--longest": longestWord(children) } as CSSProperties}
  >
    <RisingText>{children}</RisingText>
  </h1>
);
