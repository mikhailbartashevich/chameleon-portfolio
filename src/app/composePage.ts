import { composeBlocks, composeTheme, missingBlocks } from "../../shared/composer/index.ts";
import { Part } from "../../shared/page/spec.ts";
import type { Block, Brief, Theme } from "../../shared/page/spec.ts";

export type Update =
  /** The model at work, or null when the browser composes. */
  | { type: "author"; author: string | null }
  | { type: "theme"; theme: Theme }
  | { type: "block"; block: Block };

const FIRST_PART_TIMEOUT = 12_000;
const NEXT_PART_TIMEOUT = 10_000;

/** Aborts when nothing has happened for a while. */
class Watchdog {
  readonly #controller = new AbortController();
  #timer: ReturnType<typeof setTimeout>;

  constructor(patience: number) {
    this.#timer = setTimeout(() => this.#controller.abort(), patience);
  }
  get signal(): AbortSignal {
    return this.#controller.signal;
  }
  reset(patience: number): void {
    clearTimeout(this.#timer);
    this.#timer = setTimeout(() => this.#controller.abort(), patience);
  }
  stop(): void {
    clearTimeout(this.#timer);
  }
}

async function* readLines(body: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const reader = body
    .pipeThrough(new TextDecoderStream() as ReadableWritablePair<string, Uint8Array>)
    .getReader();
  let rest = "";
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    const lines = (rest + value).split("\n");
    rest = lines.pop() ?? "";
    yield* lines.filter(Boolean);
  }
  if (rest) yield rest;
}

function parseLine(line: string): Update | null {
  const json: unknown = JSON.parse(line);
  if (json !== null && typeof json === "object" && "by" in json)
    return { type: "author", author: String(json.by) };
  const { data } = Part.safeParse(json);
  if (!data) return null;
  return data.t === "theme" ? { type: "theme", theme: data } : { type: "block", block: data };
}

async function* askWorker(brief: Brief, signal: AbortSignal): AsyncGenerator<Update> {
  const watchdog = new Watchdog(FIRST_PART_TIMEOUT);
  try {
    const response = await fetch("/api/compose", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(brief),
      signal: AbortSignal.any([signal, watchdog.signal]),
    });
    if (!response.ok || !response.body) return;
    for await (const line of readLines(response.body)) {
      watchdog.reset(NEXT_PART_TIMEOUT);
      const update = parseLine(line);
      if (update) yield update;
    }
  } catch {
    // Offline, too slow or malformed. The caller completes the page.
  } finally {
    watchdog.stop();
  }
}

/** Asks the model for a page. Anything it does not deliver is composed here in the browser. */
export async function* composePage(brief: Brief, signal: AbortSignal): AsyncGenerator<Update> {
  const blocks: Block[] = [];
  let themed = false;
  /** The goodbye waits until everything else is on the page. */
  let goodbye: Block | null = null;

  const place = (block: Block): Update => {
    blocks.push(block);
    return { type: "block", block };
  };

  for await (const update of askWorker(brief, signal)) {
    if (update.type !== "block") {
      themed ||= update.type === "theme";
      yield update;
      continue;
    }
    if (update.block.t === "contact") {
      goodbye ??= update.block;
      continue;
    }
    // A page opens with a hero. If the model skipped it, a local one steps in.
    if (blocks.length === 0 && update.block.t !== "hero")
      yield place(composeBlocks(brief)[0] as Block);
    if (!blocks.some(({ t }) => t === update.block.t)) yield place(update.block);
  }
  if (signal.aborted) return;

  if (!themed) {
    yield { type: "author", author: null };
    yield { type: "theme", theme: composeTheme(brief) };
  }
  if (blocks.length === 0) {
    for (const block of composeBlocks(brief)) yield place(block);
    return;
  }
  for (const block of missingBlocks(blocks, brief))
    yield place(block.t === "contact" ? (goodbye ?? block) : block);
}
