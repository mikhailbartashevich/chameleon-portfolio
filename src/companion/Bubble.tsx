import { useEffect, useRef, useState } from "react";
import type { Ref } from "react";
import { LONGEST_QUESTION } from "../../shared/talk.ts";
import { LineForm } from "../ui/LineForm.tsx";
import type { Companion } from "./useCompanion.ts";

const OPENERS = ["What does he do?", "Tell me about the robot dog", "Is he good with AI?"];

interface BubbleProps {
  companion: Companion;
  ref: Ref<HTMLElement>;
}

/** Each word appears as it is said. */
const Words = ({ children }: { children: string }) =>
  children.split(" ").map((word, index) => (
    <span key={index} className="word">
      {word}{" "}
    </span>
  ));

const Thinking = () => (
  <span className="thinking">
    <span className="visually-hidden">Thinking</span>
    <i />
    <i />
    <i />
  </span>
);

/** What the chameleon says, and the place to answer it. */
export function Bubble({ companion, ref }: BubbleProps) {
  const { speech, question, turn, thinking, listening, listen, ask, leave } = companion;
  const [draft, setDraft] = useState("");
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (listening) input.current?.focus({ preventScroll: true });
  }, [listening]);

  const send = (text: string) => {
    if (thinking || !text) return;
    setDraft("");
    void ask(text);
  };

  return (
    <aside
      ref={ref}
      className="bubble"
      aria-label="Chameleon"
      hidden={speech === null}
      data-listening={listening || undefined}
      onKeyDown={(event) => event.key === "Escape" && leave()}
    >
      {question && <p className="question">{question}</p>}
      <div aria-live="polite" aria-busy={thinking}>
        <p className="speech" key={turn}>
          {speech ? <Words>{speech}</Words> : <Thinking />}
        </p>
      </div>
      {!listening && (
        <button type="button" className="chip" onClick={listen}>
          Ask me something
        </button>
      )}
      {listening && !question && (
        <ul className="openers" aria-label="Questions to start with">
          {OPENERS.map((opener) => (
            <li key={opener}>
              <button type="button" className="chip" onClick={() => send(opener)}>
                {opener}
              </button>
            </li>
          ))}
        </ul>
      )}
      {listening && (
        <LineForm
          ref={input}
          label="Your question"
          placeholder="Ask about Mikhail"
          action="Ask"
          value={draft}
          maxLength={LONGEST_QUESTION}
          onChange={setDraft}
          onSubmit={send}
        />
      )}
      {listening && (
        <button type="button" className="leave" aria-label="Stop talking" onClick={leave}>
          <svg viewBox="0 0 12 12" aria-hidden="true">
            <path d="M2 2l8 8M10 2l-8 8" />
          </svg>
        </button>
      )}
    </aside>
  );
}
