import type { CSSProperties, ReactNode } from "react";
import type { Block } from "../../../shared/page/spec.ts";

interface SectionProps {
  block: Extract<Block, { title: string }>;
  children: ReactNode;
}

/** The frame every titled block shares. The variant is a hook for CSS only. */
export function Section({ block, children }: SectionProps) {
  const id = `${block.t}-title`;
  return (
    <section
      className={`block ${block.t}`}
      data-block={block.t}
      data-variant={"variant" in block ? block.variant : undefined}
      aria-labelledby={id}
    >
      <h2 id={id} style={{ "--length": block.title.length } as CSSProperties}>
        {block.title}
      </h2>
      {"note" in block && block.note && <p className="note">{block.note}</p>}
      {children}
    </section>
  );
}
