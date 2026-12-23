import { useEffect, useRef, useState } from "react";
import type { Ref } from "react";
import { LONGEST_QUESTION } from "../../shared/talk.ts";
import { LineForm } from "../ui/LineForm.tsx";
import type { Companion } from "./useCompanion.ts";

interface BubbleProps {
  companion: Companion;
  ref: Ref<HTMLElement>;
}

/** What the chameleon says, and the place to answer it. */
export function Bubble({ companion, ref }: BubbleProps) {
  const { speech, thinking, listening, listen, ask, leave } = companion;
  const [question, setQuestion] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (listening) input.current?.focus({ preventScroll: true });
  }, [listening]);

  return (
    <aside
      ref={ref}
      className="bubble"
      aria-label="Chameleon"
      hidden={speech === null}
      onKeyDown={(event) => event.key === "Escape" && leave()}
    >
      <p aria-live="polite" aria-busy={thinking}>
        {speech || <span className="thinking">Hm</span>}
      </p>
      {listening ? (
        <>
          <LineForm
            ref={input}
            label="Your question"
            placeholder="What does he do?"
            action="Ask"
            value={question}
            maxLength={LONGEST_QUESTION}
            onChange={setQuestion}
            onSubmit={(text) => {
              if (thinking) return;
              setQuestion("");
              void ask(text);
            }}
          />
          <button type="button" className="aside-action" onClick={leave}>
            Leave it alone
          </button>
        </>
      ) : (
        <button type="button" className="aside-action" onClick={listen}>
          Ask it something
        </button>
      )}
    </aside>
  );
}
