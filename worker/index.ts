import { Brief } from "../shared/page/spec.ts";
import { Talk } from "../shared/talk.ts";
import { compose } from "./compose.ts";
import { talk } from "./talk.ts";
import { streamText } from "./textStream.ts";

export interface Env {
  AI: Ai;
  PAGE_LIMITER: RateLimit;
  TALK_LIMITER: RateLimit;
}

/** One thing a visitor can ask for: what a valid request is, how often, and who answers it. */
interface Route<Input> {
  schema: { safeParse: (value: unknown) => { data?: Input } };
  limiter: (env: Env) => RateLimit;
  answer: (ai: Ai, input: Input) => Promise<AsyncGenerator<string> | null>;
  contentType: string;
}
type Handler = (request: Request, env: Env) => Promise<Response>;

const MAX_BODY = 8_000;

const refuse = (status: number, error: string) =>
  Response.json({ error }, { status, headers: { "cache-control": "no-store" } });

function isForeign(request: Request): boolean {
  const origin = request.headers.get("origin");
  return origin !== null && new URL(origin).host !== new URL(request.url).host;
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function handle<Input>({ schema, limiter, answer, contentType }: Route<Input>): Handler {
  return async (request, env) => {
    if (request.method !== "POST") return refuse(405, "Use POST.");
    if (isForeign(request)) return refuse(403, "Wrong origin.");

    const text = await request.text();
    if (text.length > MAX_BODY) return refuse(413, "Too long.");
    const { data } = schema.safeParse(parseJson(text));
    if (!data) return refuse(400, "Bad request.");

    const visitor = request.headers.get("cf-connecting-ip") ?? "local";
    const { success } = await limiter(env).limit({ key: visitor });
    if (!success) return refuse(429, "Too many requests in a minute.");

    const pieces = await answer(env.AI, data);
    return pieces ? streamText(pieces, contentType) : refuse(503, "No model is available.");
  };
}

const routes: Record<string, Handler> = {
  "/api/compose": handle({
    schema: Brief,
    limiter: (env) => env.PAGE_LIMITER,
    answer: compose,
    contentType: "application/x-ndjson",
  }),
  "/api/talk": handle({
    schema: Talk,
    limiter: (env) => env.TALK_LIMITER,
    answer: talk,
    contentType: "text/plain",
  }),
};

export default {
  async fetch(request, env) {
    const route = routes[new URL(request.url).pathname];
    if (route) return route(request, env);
    // Someone typed a wrong address: there is only one page.
    if (request.headers.get("sec-fetch-mode") === "navigate")
      return Response.redirect(new URL("/", request.url).href, 302);
    return refuse(404, "Not found.");
  },
} satisfies ExportedHandler<Env>;
