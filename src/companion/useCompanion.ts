import { useEffect, useRef, useState } from "react";
import { MEMORY } from "../../shared/talk.ts";
import type { Line } from "../../shared/talk.ts";
import { askChameleon } from "./askChameleon.ts";
import { remark } from "./smallTalk.ts";

const GREETING = "Ask me about Mikhail. I live here, I hear things.";
const REMARK_MS = 5_000;

export interface Companion {
  /** What it is saying, or null when it is quiet. Empty while it thinks. */
  speech: string | null;
  thinking: boolean;
  /** True while the visitor can type to it. */
  listening: boolean;
  pet: () => void;
  listen: () => void;
  ask: (question: string) => Promise<void>;
  leave: () => void;
}

/** The chameleon as someone to talk to: what it says, and what it remembers of the conversation. */
export function useCompanion(mood: string): Companion {
  const [speech, setSpeech] = useState<string | null>(null);
  const [thinking, setThinking] = useState(false);
  const [listening, setListening] = useState(false);
  const memory = useRef<Line[]>([]);
  const petted = useRef(0);
  const running = useRef<AbortController>(undefined);
  useEffect(() => () => running.current?.abort(), []);

  // A remark fades on its own. A conversation stays until the visitor leaves it.
  useEffect(() => {
    if (speech === null || listening) return;
    const timer = setTimeout(setSpeech, REMARK_MS, null);
    return () => clearTimeout(timer);
  }, [speech, listening]);

  function pet() {
    if (!listening) setSpeech(remark(petted.current++));
  }

  function listen() {
    setListening(true);
    setSpeech(memory.current.at(-1)?.text ?? GREETING);
  }

  async function ask(question: string) {
    if (!question || thinking) return;
    const { signal } = (running.current = new AbortController());
    memory.current.push({ who: "visitor", text: question });
    setSpeech("");
    setThinking(true);

    let answer = "";
    for await (const piece of askChameleon(
      { mood, lines: memory.current.slice(-MEMORY) },
      signal,
    )) {
      answer += piece;
      if (!signal.aborted) setSpeech(answer);
    }
    if (answer.trim()) memory.current.push({ who: "chameleon", text: answer.trim().slice(0, 600) });
    setThinking(false);
  }

  function leave() {
    running.current?.abort();
    setListening(false);
    setSpeech(null);
  }

  return { speech, thinking, listening, pet, listen, ask, leave };
}
