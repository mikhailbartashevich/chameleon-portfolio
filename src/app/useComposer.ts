import { startTransition, useEffect, useReducer, useRef } from "react";
import { previewTheme, restingTheme } from "../../shared/composer/index.ts";
import type { Block, Theme } from "../../shared/page/spec.ts";
import { loadFonts } from "../theme/fonts.ts";
import { composePage } from "./composePage.ts";
import type { Update } from "./composePage.ts";
import type { Visitor } from "./visitor.ts";

export type Stage = "arrival" | "composing" | "page";

export interface ComposerState {
  stage: Stage;
  /** What the visitor asked for last. */
  vibe: string;
  theme: Theme;
  blocks: readonly Block[];
  author: string | null;
  complete: boolean;
}

type Action =
  | Update
  | { type: "preview"; theme: Theme }
  | { type: "start"; vibe: string }
  | { type: "complete" };

function reduce(state: ComposerState, action: Action): ComposerState {
  switch (action.type) {
    case "preview":
      return state.stage === "arrival" ? { ...state, theme: action.theme } : state;
    case "start":
      return {
        ...state,
        stage: "composing",
        vibe: action.vibe,
        blocks: [],
        author: null,
        complete: false,
      };
    case "author":
      return { ...state, author: action.author };
    case "theme":
      return { ...state, theme: action.theme };
    case "block":
      return { ...state, stage: "page", blocks: [...state.blocks, action.block] };
    case "complete":
      return { ...state, complete: true };
  }
}

/** Long enough for the beads to cover the old page. */
const COVER_MS = 1_300;
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));

const describe = ({ mood, layout, shot }: Theme) => `${mood}, ${layout} layout, ${shot} shot`;

export interface Composer extends ComposerState {
  /** Tries a vibe on without asking the model. */
  preview: (vibe: string) => void;
  compose: (vibe: string) => Promise<void>;
}

export function useComposer(visitor: Visitor): Composer {
  const [state, dispatch] = useReducer(reduce, null, () => ({
    stage: "arrival" as const,
    vibe: "",
    theme: restingTheme(visitor),
    blocks: [],
    author: null,
    complete: false,
  }));
  const running = useRef<AbortController>(undefined);
  useEffect(() => () => running.current?.abort(), []);

  async function compose(vibe: string) {
    running.current?.abort();
    const { signal } = (running.current = new AbortController());
    const covered = wait(visitor.calm ? 0 : COVER_MS);
    const brief = {
      vibe,
      ...visitor,
      ...(state.stage === "page" && { previous: describe(state.theme) }),
    };
    startTransition(() => dispatch({ type: "start", vibe }));

    for await (const update of composePage(brief, signal)) {
      if (update.type === "theme") await loadFonts(update.theme);
      if (update.type === "block") await covered;
      if (signal.aborted) return;
      startTransition(() => dispatch(update));
    }
    if (!signal.aborted) dispatch({ type: "complete" });
  }

  const preview = (vibe: string) =>
    dispatch({ type: "preview", theme: previewTheme({ vibe, ...visitor }) });
  return { ...state, preview, compose };
}
