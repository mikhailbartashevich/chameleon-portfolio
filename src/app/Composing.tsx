import type { CSSProperties } from "react";
import { RisingText } from "../ui/RisingText.tsx";

/** The visitor's own words, as large as the screen, while the skin covers the old page. */
export function Composing({ vibe }: { vibe: string }) {
  const wish = vibe.trim() || "Surprise";
  const words = wish.split(/\s+/);
  const sizes = {
    "--length": wish.length,
    "--words": words.length,
    "--longest": Math.max(...words.map((word) => word.length)),
  } as CSSProperties;
  return (
    <div className="composing">
      <p className="visually-hidden" role="status">
        Changing color
      </p>
      <p className="wish" aria-hidden="true" style={sizes}>
        <RisingText>{wish}</RisingText>
      </p>
    </div>
  );
}
