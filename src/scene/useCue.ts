import { useEffect, useEffectEvent } from "react";
import { shotOf } from "../../shared/page/shot.ts";
import type { Block, BlockKind, Theme } from "../../shared/page/spec.ts";
import type { Stage as AppStage } from "../app/useComposer.ts";
import type { FormName } from "./forms/index.ts";
import type { Cue } from "./Stage.ts";

/** Lively forms for work, a quiet one for words, and the chameleon to say hello and goodbye. */
const FORM_FOR: Record<BlockKind, FormName> = {
  hero: "chameleon",
  about: "orb",
  experience: "helix",
  projects: "wave",
  skills: "orb",
  quote: "orb",
  article: "orb",
  contact: "chameleon",
};
type Branch = Cue["branch"];

const findPerch = (name: string) => document.querySelector<HTMLElement>(`[data-perch="${name}"]`);
const isShown = (element: HTMLElement | null): element is HTMLElement =>
  Boolean(element && element.offsetWidth > 0);

function cueAt(form: FormName, perch: HTMLElement | null): Cue {
  return {
    form,
    perch,
    branch: (perch?.dataset.branch as Branch | undefined) ?? "both",
    fade: Number(perch?.dataset.fade ?? 0),
  };
}

type Frame = Pick<Theme, "layout" | "shot" | "transition">;

/** What each shot opens with. */
const OPENING: Record<Theme["shot"], Pick<Cue, "form" | "branch">> = {
  perch: { form: "chameleon", branch: "right" },
  closeup: { form: "chameleon", branch: "none" },
  tiny: { form: "chameleon", branch: "none" },
  terrain: { form: "wave", branch: "none" },
  tunnel: { form: "tunnel", branch: "none" },
};
/** Behind text the scene steps back towards the color of the page. */
const FADE = { board: 0.3, strip: 0.45 };

function openingCue(frame: Frame): Cue {
  return { ...cueAt("chameleon", findPerch("hero")), ...OPENING[shotOf(frame)] };
}

/** Layouts that put text on panels have the scene behind all of them, in one piece. */
function backdropCue(kind: BlockKind, frame: Frame, perch: HTMLElement): Cue {
  const opening = OPENING[shotOf(frame)].form;
  if (frame.layout === "bento")
    return {
      form: opening === "tunnel" ? "tunnel" : "wave",
      perch,
      branch: "none",
      fade: FADE.board,
    };
  const form = opening === "chameleon" ? FORM_FOR[kind] : opening;
  return { form, perch, branch: "both", fade: FADE.strip };
}

function cueForBlock(kind: BlockKind, frame: Frame): Cue {
  const hero = findPerch("hero");
  // The hero stays in view beside the text, so every form can use its perch.
  if (
    frame.layout === "sidebar" &&
    hero &&
    getComputedStyle(hero.parentElement as Element).position === "sticky"
  )
    // The branch ends before the text on the right.
    return { ...cueAt(FORM_FOR[kind], hero), branch: "left" };
  // Cards slide over the opening shot, which stays where it is.
  if (kind === "hero" || frame.layout === "stack") return openingCue(frame);
  const aside = findPerch("aside");
  if (isShown(aside) && (frame.layout === "bento" || frame.layout === "reel"))
    return backdropCue(kind, frame, aside);
  const own = findPerch(kind);
  if (isShown(own)) return cueAt(FORM_FOR[kind], own);
  if (isShown(aside)) return cueAt(FORM_FOR[kind], aside);
  // No room beside the text: the opening shot scrolls away with the hero.
  return openingCue(frame);
}

/** Decides which form the scene shows, from the stage of the app and the block being read. */
export function useCue(
  stage: AppStage,
  { layout, shot, transition }: Theme,
  blocks: readonly Block[],
  play: (cue: Cue) => void,
): void {
  const show = useEffectEvent(play);

  useEffect(() => {
    if (stage === "arrival") show(cueAt("chameleon", findPerch("arrival")));
    if (stage === "composing") show(cueAt(transition, null));
    if (stage !== "page") return;

    const frame = { layout, shot, transition };
    // A line through the middle of the window: the block that crosses it is being read.
    const observer = new IntersectionObserver(
      (entries) => {
        const reading = entries.findLast((entry) => entry.isIntersecting)?.target as
          | HTMLElement
          | undefined;
        if (reading) show(cueForBlock(reading.dataset.block as BlockKind, frame));
      },
      { rootMargin: layout === "reel" ? "0px -50% 0px -50%" : "-50% 0px -50% 0px" },
    );
    show(cueForBlock("hero", frame));
    for (const block of document.querySelectorAll("[data-block]")) observer.observe(block);
    return () => observer.disconnect();
  }, [stage, layout, shot, transition, blocks]);
}
