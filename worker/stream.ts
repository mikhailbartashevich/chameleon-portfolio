import { guard } from "../shared/page/guard.ts";
import { Part } from "../shared/page/spec.ts";

interface Chunk {
  response?: string | null;
  choices?: { delta?: { content?: string | null } }[];
}

/** Reads text out of a Workers AI event stream, in either the native or the OpenAI shape. */
export async function* readTokens(stream: ReadableStream<Uint8Array>): AsyncGenerator<string> {
  const decoder = new TextDecoder();
  let buffer = "";
  for await (const bytes of stream) {
    buffer += decoder.decode(bytes, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";
    for (const line of lines) {
      if (!line.startsWith("data:")) continue;
      const data = line.slice(5).trim();
      if (data === "[DONE]") return;
      try {
        const chunk = JSON.parse(data) as Chunk;
        const text = chunk.choices?.[0]?.delta?.content ?? chunk.response;
        if (text) yield text;
      } catch {
        // A malformed event is skipped. The next one still carries its own text.
      }
    }
  }
}

/** Yields each complete top-level {...}, so fences, arrays or pretty printing do no harm. */
export async function* readObjects(source: AsyncIterable<string>): AsyncGenerator<string> {
  let depth = 0;
  let inString = false;
  let escaped = false;
  let current = "";
  for await (const text of source) {
    for (const ch of text) {
      if (depth > 0) current += ch;
      if (inString) {
        if (escaped) escaped = false;
        else if (ch === "\\") escaped = true;
        else if (ch === '"') inString = false;
        continue;
      }
      if (ch === '"' && depth > 0) inString = true;
      else if (ch === "{" && depth++ === 0) current = ch;
      else if (ch === "}" && depth > 0 && --depth === 0) yield current;
    }
  }
}

/** Validated parts only: the theme first, then each kind of block once. */
export async function* readParts(source: AsyncIterable<string>): AsyncGenerator<Part> {
  const seen = new Set<Part["t"]>();
  for await (const json of readObjects(source)) {
    let raw: unknown;
    try {
      raw = JSON.parse(json);
    } catch {
      continue;
    }
    const parsed = Part.safeParse(raw);
    const part = parsed.success ? guard(parsed.data) : null;
    if (!part || seen.has(part.t)) continue;
    if (part.t !== "theme" && !seen.has("theme")) continue;
    seen.add(part.t);
    yield part;
  }
}
