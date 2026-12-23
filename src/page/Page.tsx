import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { shotOf } from "../../shared/page/shot.ts";
import { LONGEST_VIBE } from "../../shared/page/spec.ts";
import type { Block, Theme } from "../../shared/page/spec.ts";
import { person } from "../../shared/profile.ts";
import { ProfileLinks } from "../ui/ProfileLinks.tsx";
import { LineForm } from "../ui/LineForm.tsx";
import { BlockView } from "./blocks/BlockView.tsx";
import { useSidewaysWheel } from "./layouts/useSidewaysWheel.ts";
import { useStackedCards } from "./layouts/useStackedCards.ts";
import { useTilt } from "./layouts/useTilt.ts";
import { useRetreat } from "./useRetreat.ts";

interface PageProps {
  theme: Theme;
  blocks: readonly Block[];
  author: string | null;
  complete: boolean;
  onCompose: (vibe: string) => void;
  onTalk: () => void;
}

const credit = (author: string | null) =>
  author
    ? `${author} chose the look, the order and the wording just now. The facts are mine.`
    : "The look, the order and the wording were chosen in your browser just now. The facts are mine.";

export function Page({ theme, blocks, author, complete, onCompose, onTalk }: PageProps) {
  const [vibe, setVibe] = useState("");
  const main = useRef<HTMLElement>(null);
  const dock = useRetreat();
  useSidewaysWheel(main, theme.layout === "reel");
  useTilt(main);
  useStackedCards(main, theme.layout === "stack", blocks);

  // A new page starts at its headline, for the eye and for the screen reader.
  useEffect(() => {
    scrollTo(0, 0);
    main.current?.querySelector("h1")?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="page" data-layout={theme.layout} data-shot={shotOf(theme)}>
      <header className="masthead">
        <p>
          {person.name}
          <span>{person.role}</span>
        </p>
        <ProfileLinks />
      </header>
      <div className="perch aside" data-perch="aside" />
      <main
        ref={main}
        aria-busy={!complete}
        style={{ "--rows": Math.max(1, blocks.length - 1) } as CSSProperties}
      >
        {blocks.map((block) => (
          <BlockView key={block.t} block={block} />
        ))}
        {complete && (
          <footer data-block="contact">
            <p>{credit(author)}</p>
          </footer>
        )}
      </main>
      <div className="dock" ref={dock}>
        <LineForm
          label="Another vibe"
          placeholder="Another vibe?"
          action="Change"
          value={vibe}
          maxLength={LONGEST_VIBE}
          onChange={setVibe}
          onSubmit={onCompose}
        />
        <button type="button" className="talk" aria-label="Talk to the chameleon" onClick={onTalk}>
          Talk
        </button>
      </div>
    </div>
  );
}
