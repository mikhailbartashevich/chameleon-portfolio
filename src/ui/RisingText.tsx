import type { CSSProperties } from "react";

/** Text that rises word by word from behind its own baseline. Still plain text for a screen reader. */
export const RisingText = ({ children }: { children: string }) =>
  children.split(" ").map((word, index) => (
    <span key={index}>
      <span className="rising">
        <span style={{ "--index": index } as CSSProperties}>{word}</span>
      </span>{" "}
    </span>
  ));
