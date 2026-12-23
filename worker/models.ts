import { readTokens } from "./stream.ts";

interface Model {
  id: string;
  name: string;
  /** Turns reasoning off or down. The free allowance is better spent on the answer itself. */
  options: Record<string, unknown>;
}

/** Tried in order. Both run on the free Workers AI allowance. */
const MODELS: readonly Model[] = [
  {
    id: "@cf/zai-org/glm-4.7-flash",
    name: "GLM 4.7 Flash",
    options: { chat_template_kwargs: { enable_thinking: false } },
  },
  { id: "@cf/openai/gpt-oss-20b", name: "gpt-oss-20b", options: { reasoning_effort: "low" } },
];

export interface Message {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface Question<T> {
  messages: readonly Message[];
  temperature: number;
  maxTokens: number;
  /** Turns the text of the model into something usable, piece by piece. */
  read: (tokens: AsyncIterable<string>) => AsyncGenerator<T>;
}

export interface Answer<T> {
  model: string;
  parts: AsyncGenerator<T>;
}

async function ask<T>(ai: Ai, model: Model, question: Question<T>): Promise<AsyncGenerator<T>> {
  // The generated types list known models only, and new ones reach the API first.
  const run = ai.run.bind(ai) as (id: string, input: object) => Promise<ReadableStream<Uint8Array>>;
  const stream = await run(model.id, {
    messages: question.messages,
    stream: true,
    temperature: question.temperature,
    max_completion_tokens: question.maxTokens,
    ...model.options,
  });
  return question.read(readTokens(stream));
}

async function* startingWith<T>(first: T, rest: AsyncIterable<T>): AsyncGenerator<T> {
  yield first;
  yield* rest;
}

/** The first model that produces something usable, or null when none does. */
export async function askModels<T>(ai: Ai, question: Question<T>): Promise<Answer<T> | null> {
  for (const model of MODELS) {
    try {
      const parts = await ask(ai, model, question);
      const first = await parts.next();
      if (!first.done) return { model: model.name, parts: startingWith(first.value, parts) };
      console.warn("No usable parts from", model.id);
    } catch (error) {
      console.warn("Failed:", model.id, error instanceof Error ? error.message : error);
    }
  }
  return null;
}
