import type { Talk } from "../../shared/talk.ts";
import { answerLocally } from "./smallTalk.ts";

const PATIENCE = 12_000;

async function* askWorker(talk: Talk, signal: AbortSignal): AsyncGenerator<string> {
  const response = await fetch("/api/talk", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(talk),
    signal: AbortSignal.any([signal, AbortSignal.timeout(PATIENCE)]),
  });
  if (!response.ok || !response.body) return;
  const reader = response.body
    .pipeThrough(new TextDecoderStream() as ReadableWritablePair<string, Uint8Array>)
    .getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) return;
    yield value;
  }
}

/** The answer, piece by piece. Without a model the chameleon falls back on what it knows by heart. */
export async function* askChameleon(talk: Talk, signal: AbortSignal): AsyncGenerator<string> {
  let answered = false;
  try {
    for await (const piece of askWorker(talk, signal)) {
      answered = true;
      yield piece;
    }
  } catch {
    // Offline or too slow. Whatever has been said stays said.
  }
  if (!answered && !signal.aborted) yield answerLocally(talk.lines.at(-1)?.text ?? "");
}
