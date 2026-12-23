import { useRef } from "react";
import type { CSSProperties } from "react";
import { RisingText } from "./RisingText.tsx";
import { useRepel } from "./useRepel.ts";

const longestWord = (text: string) => Math.max(...text.split(" ").map((word) => word.length));

/** The main heading of a screen. CSS sets its size from the length, so any headline fills its box. */
export function Headline({ children }: { children: string }) {
  const text = useRef<HTMLHeadingElement>(null);
  useRepel(text);
  return (
    <h1
      ref={text}
      className="headline"
      tabIndex={-1}
      style={{ "--length": children.length, "--longest": longestWord(children) } as CSSProperties}
    >
      <RisingText>{children}</RisingText>
    </h1>
  );
}
