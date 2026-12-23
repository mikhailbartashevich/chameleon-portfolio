import { describe, expect, it } from "vitest";
import { contrast } from "../shared/theme/color.ts";
import { guard } from "../shared/page/guard.ts";
import {
  composeBlocks,
  composeLocally,
  composeTheme,
  missingBlocks,
  previewTheme,
  restingTheme,
} from "../shared/composer/index.ts";
import { Part } from "../shared/page/spec.ts";
import type { Block, Brief } from "../shared/page/spec.ts";
import { resolveTokens } from "../shared/theme/tokens.ts";
import worker from "../worker/index.ts";
import type { Env } from "../worker/index.ts";
import { readParts } from "../worker/stream.ts";

const brief: Brief = {
  vibe: "",
  hour: 15,
  weekday: "Wednesday",
  scheme: "light",
  device: "desktop",
  calm: false,
};
const VIBES = [
  "",
  "I'm hiring, two minutes",
  "Fellow engineer",
  "Quiet Sunday, tea",
  "Arcade at midnight",
  "ocean",
  "punk",
  "космос",
  "🦎",
  "beige but angry",
  "red night",
  "sunset",
];

const theme = {
  t: "theme",
  mood: "wet slate",
  bg: "#20313a",
  ink: "#e8f0f2",
  accent: "#e4b04a",
  accent2: "#6fb7a8",
  display: "editorial",
  body: "serif",
  radius: 4,
  density: "airy",
  loudness: "quiet",
  motion: "gentle",
  pattern: "bands",
  bead: "scales",
  finish: "pearl",
  light: "dusk",
  layout: "scroll",
  shot: "closeup",
  entrance: "drift",
  transition: "rain",
};
const hero = {
  t: "hero",
  variant: "letter",
  headline: "Stay in, it is raining.",
  lede: "I build frontend systems, and I will be brief.",
};

async function* chunks(text: string, size = 7) {
  for (let i = 0; i < text.length; i += size) yield text.slice(i, i + size);
}
async function collect<T>(source: AsyncIterable<T>): Promise<T[]> {
  const all: T[] = [];
  for await (const item of source) all.push(item);
  return all;
}

describe("local composer", () => {
  it("makes a valid page for any vibe, at any hour, in both schemes", () => {
    for (const vibe of VIBES)
      for (const hour of [0, 7, 12, 18, 23])
        for (const scheme of ["light", "dark"] as const) {
          const page = composeLocally({ ...brief, vibe, hour, scheme });
          for (const part of page) {
            expect(Part.safeParse(part).error).toBeUndefined();
            expect(guard(part)).toEqual(part);
          }
          expect(page[1]?.t).toBe("hero");
          expect(page.at(-1)?.t).toBe("contact");
        }
  });

  it("respects reduced motion", () => {
    expect(composeTheme({ ...brief, vibe: "arcade", calm: true }).motion).toBe("still");
  });

  it("fills only what is missing", () => {
    expect(missingBlocks([hero as Block], brief).map((b) => b.t)).toEqual([
      "projects",
      "experience",
      "contact",
    ]);
    expect(missingBlocks(composeBlocks(brief), brief)).toEqual([]);
  });
});

describe("first screen", () => {
  it("looks the same at any hour and stays muted", () => {
    for (const scheme of ["light", "dark"] as const) {
      const theme = Part.parse(restingTheme({ scheme, calm: false }));
      expect(theme).toEqual(restingTheme({ scheme, calm: false }));
      expect(theme).toMatchObject({ pattern: "fade", finish: "matte" });
    }
    expect(restingTheme({ scheme: "dark", calm: true }).motion).toBe("still");
  });
});

describe("trying a vibe on", () => {
  it("changes colors but nothing that moves the page", () => {
    const { display, body, radius, density, loudness, layout, entrance, motion } =
      restingTheme(brief);
    const preview = previewTheme({ ...brief, vibe: "arcade at midnight" });
    expect(preview).toMatchObject({
      display,
      body,
      radius,
      density,
      loudness,
      layout,
      entrance,
      motion,
    });
    expect(preview.bg).not.toBe(restingTheme(brief).bg);
  });
});

describe("colors", () => {
  it("keeps text readable even when the composer picks badly", () => {
    const bad = ["#777777", "#ffff00", "#0000ff", "#ffffff", "#000000", "#ff2266"];
    for (const bg of bad)
      for (const ink of bad)
        for (const accent of bad) {
          const t = resolveTokens({ ...composeTheme(brief), bg, ink, accent });
          expect(contrast(t.ink, t.bg)).toBeGreaterThanOrEqual(7);
          expect(contrast(t.muted, t.bg)).toBeGreaterThanOrEqual(4.5);
          expect(contrast(t["accent-text"], t.bg)).toBeGreaterThanOrEqual(4.5);
          expect(contrast(t["on-accent"], t.accent)).toBeGreaterThanOrEqual(4.5);
        }
  });
});

describe("model output", () => {
  it("survives fences, arrays, pretty printing and broken parts", async () => {
    const text = `Sure! \`\`\`json\n[${JSON.stringify(theme, null, 2)},\n{"t":"hero","headline":},\n${JSON.stringify(hero)},\n{"t":"weather"},${JSON.stringify({ ...hero, headline: "Second hero" })}]\n\`\`\``;
    expect((await collect(readParts(chunks(text)))).map((p) => p.t)).toEqual(["theme", "hero"]);
  });

  it("drops invented ids and falls back on unknown variants", async () => {
    const block = {
      t: "projects",
      variant: "hologram",
      title: "Things that move",
      projects: ["pidog", "skynet", "pidog"],
    };
    const [, result] = await collect(
      readParts(chunks(JSON.stringify(theme) + JSON.stringify(block))),
    );
    expect(result).toMatchObject({ variant: "cards", projects: ["pidog"] });
  });

  it("forgives small slips in a theme", async () => {
    const sloppy = { ...theme, bg: "20313A", display: " Editorial" };
    expect(await collect(readParts(chunks(JSON.stringify(sloppy))))).toEqual([theme]);
  });

  it("puts the real notes in place of rewritten ones", async () => {
    const about = { t: "about", variant: "statement", title: "About", notes: ["I do it all"] };
    const [, result] = await collect(
      readParts(chunks(JSON.stringify(theme) + JSON.stringify(about))),
    );
    expect(result).toMatchObject({ t: "about", notes: ["platform", "product"] });
  });

  it("rejects copy that states facts", () => {
    const as = (headline: string) =>
      guard({ ...(hero as Extract<Block, { t: "hero" }>), headline });
    expect(as("20 years of React")).toBeNull();
    expect(as("Ex-Google engineer")).toBeNull();
    expect(as("Visit www.example.com")).toBeNull();
    expect(as("I make slow things quick")).not.toBeNull();
  });
});

describe("worker", () => {
  const sse = (text: string) =>
    new Response(
      [...text.match(/[\s\S]{1,9}/g)!]
        .map((c) => `data: ${JSON.stringify({ choices: [{ delta: { content: c } }] })}\n\n`)
        .join("") + "data: [DONE]\n\n",
    ).body!;
  const env = (run: (model: string) => unknown, success = true) =>
    ({
      AI: { run: async (model: string) => run(model) },
      PAGE_LIMITER: { limit: async () => ({ success }) },
      TALK_LIMITER: { limit: async () => ({ success }) },
    }) as unknown as Env;
  const post = (body: unknown, headers: Record<string, string> = {}, path = "/api/compose") =>
    new Request(`https://site.test${path}`, {
      method: "POST",
      body: JSON.stringify(body),
      headers,
    }) as never;
  const send = (request: Request, e: Env) => worker.fetch(request as never, e);

  it("streams the model name, then valid parts", async () => {
    const response = await send(
      post(brief),
      env(() => sse(`${JSON.stringify(theme)}\n${JSON.stringify(hero)}`)),
    );
    const lines = (await response.text())
      .trim()
      .split("\n")
      .map((l) => JSON.parse(l));
    expect(lines).toEqual([{ by: "GLM 4.7 Flash" }, theme, hero]);
  });

  it("tries the second model when the first one fails", async () => {
    const response = await send(
      post(brief),
      env((model) => {
        if (model.includes("glm")) throw new Error("capacity");
        return sse(JSON.stringify(theme));
      }),
    );
    expect(await response.text()).toContain("gpt-oss-20b");
  });

  it("answers 503 when the quota is gone, so the browser composes", async () => {
    const response = await send(
      post(brief),
      env(() => {
        throw new Error("4006: out of neurons");
      }),
    );
    expect(response.status).toBe(503);
  });

  it("refuses bad input, other sites and floods", async () => {
    const ok = env(() => sse(""));
    expect((await send(post({ vibe: "x".repeat(141) }), ok)).status).toBe(400);
    expect((await send(post({ ...brief, vibe: "x".repeat(9000) }), ok)).status).toBe(413);
    expect((await send(post(brief, { origin: "https://evil.test" }), ok)).status).toBe(403);
    expect(
      (
        await send(
          post(brief),
          env(() => sse(""), false),
        )
      ).status,
    ).toBe(429);
  });

  it("answers as the chameleon, in plain text", async () => {
    const talk = { mood: "at rest", lines: [{ who: "visitor", text: "What does he do?" }] };
    const response = await send(
      post(talk, {}, "/api/talk"),
      env(() => sse("  He makes big frontends readable.")),
    );
    expect(response.headers.get("content-type")).toContain("text/plain");
    expect(await response.text()).toBe("He makes big frontends readable.");
  });

  it("takes a question only as the last line, and only a short one", async () => {
    const ok = env(() => sse("Hm."));
    const ask = (lines: unknown[]) => send(post({ mood: "", lines }, {}, "/api/talk"), ok);
    expect((await ask([{ who: "chameleon", text: "I said so." }])).status).toBe(400);
    expect((await ask([{ who: "visitor", text: "x".repeat(300) }])).status).toBe(400);
    expect((await ask([])).status).toBe(400);
  });
});
