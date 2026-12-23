import type { Talk } from "../shared/talk.ts";
import { askModels } from "./models.ts";
import { talkPrompt } from "./prompts/talk.ts";

/** Starts at the first visible letter, so an empty answer counts as none. */
async function* readSpeech(tokens: AsyncIterable<string>): AsyncGenerator<string> {
  let started = false;
  for await (const token of tokens) {
    const text = started ? token : token.trimStart();
    if (!text) continue;
    started = true;
    yield text;
  }
}

/** Has a model answer as the chameleon. Null when no model is available. */
export async function talk(ai: Ai, { mood, lines }: Talk): Promise<AsyncGenerator<string> | null> {
  const answer = await askModels(ai, {
    messages: [
      { role: "system", content: talkPrompt(mood) },
      ...lines.map(({ who, text }) => ({
        role: who === "visitor" ? ("user" as const) : ("assistant" as const),
        content: text,
      })),
    ],
    temperature: 0.6,
    maxTokens: 400,
    read: readSpeech,
  });
  return answer && answer.parts;
}
