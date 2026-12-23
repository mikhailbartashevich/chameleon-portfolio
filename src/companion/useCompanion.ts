import { useEffect, useRef, useState } from "react";
import { MEMORY } from "../../shared/talk.ts";
import type { Line } from "../../shared/talk.ts";
import type { Attention, Touch } from "../scene/rig/Creature.ts";
import { askChameleon } from "./askChameleon.ts";
import { remark } from "./smallTalk.ts";

const GREETING = "Ask me about Mikhail. I live here, I hear things.";
const REMARK_MS = 5_000;

export interface Companion {
  /** What it is saying, or null when it is quiet. Empty while it thinks. */
  speech: string | null;
  /** The last thing the visitor asked in this conversation. */
  question: string | null;
  /** Changes with every new thing it says. */
  turn: number;
  thinking: boolean;
  /** True while the visitor can type to it. */
  listening: boolean;
  attention: Attention;
  feel: (touch: Touch) => void;
  listen: () => void;
  ask: (question: string) => Promise<void>;
  leave: () => void;
}

/** The chameleon as someone to talk to: what it says, and what it remembers of the conversation. */
export function useCompanion(mood: string): Companion {
  const [speech, setSpeech] = useState<string | null>(null);
  const [question, setQuestion] = useState<string | null>(null);
  const [turn, setTurn] = useState(0);
  const [thinking, setThinking] = useState(false);
  const [listening, setListening] = useState(false);
  const memory = useRef<Line[]>([]);
  const felt = useRef<Record<Touch, number>>({ petted: 0, tail: 0, fly: 0 });
  const running = useRef<AbortController>(undefined);
  useEffect(() => () => running.current?.abort(), []);

  // A remark fades on its own. A conversation stays until the visitor leaves it.
  useEffect(() => {
    if (speech === null || listening) return;
    const timer = setTimeout(setSpeech, REMARK_MS, null);
    return () => clearTimeout(timer);
  }, [speech, listening]);

  function say(line: string) {
    setSpeech(line);
    setTurn((count) => count + 1);
  }

  function feel(touch: Touch) {
    const line = remark(touch, felt.current[touch]++);
    if (line && !listening) say(line);
  }

  function listen() {
    setListening(true);
    say(GREETING);
  }

  async function ask(text: string) {
    if (!text || thinking) return;
    const { signal } = (running.current = new AbortController());
    memory.current.push({ who: "visitor", text });
    setQuestion(text);
    say("");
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
    setQuestion(null);
    setSpeech(null);
  }

  const attention = listening ? "listening" : speech === null ? "free" : "speaking";
  return { attention, speech, question, turn, thinking, listening, feel, listen, ask, leave };
}
