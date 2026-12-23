import type { Brief, Wire } from "../shared/page/spec.ts";
import { askModels } from "./models.ts";
import type { Answer } from "./models.ts";
import { composePrompt, visitorMessage } from "./prompts/compose.ts";
import { readParts } from "./stream.ts";
import type { Part } from "../shared/page/spec.ts";

async function* toWire({ model, parts }: Answer<Part>): AsyncGenerator<Wire> {
  yield { by: model };
  yield* parts;
}

/** Has a model design a page. Null when no model is available. */
export async function compose(ai: Ai, brief: Brief): Promise<AsyncGenerator<string> | null> {
  const answer = await askModels(ai, {
    messages: [
      { role: "system", content: composePrompt() },
      { role: "user", content: visitorMessage(brief) },
    ],
    temperature: 0.8,
    maxTokens: 1_600,
    read: readParts,
  });
  return answer && toLines(toWire(answer));
}

async function* toLines(values: AsyncIterable<unknown>): AsyncGenerator<string> {
  for await (const value of values) yield `${JSON.stringify(value)}\n`;
}
