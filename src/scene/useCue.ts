import { useEffectEvent, useLayoutEffect } from "react";
import { shotOf } from "../../shared/page/shot.ts";
import type { Block, BlockKind, Theme } from "../../shared/page/spec.ts";
import type { Stage as AppStage } from "../app/useComposer.ts";
import type { FormName } from "./forms/index.ts";
import type { Cue } from "./Stage.ts";

/** An eye that reads along with the words, a mosaic of the projects, and the chameleon to say hello and goodbye. */
const FORM_FOR: Record<BlockKind, FormName> = {
  hero: "chameleon",
  about: "eye",
  experience: "helix",
  projects: "mosaic",
  skills: "eye",
  quote: "eye",
  article: "eye",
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
  // Panels would hide most of a picture, so projects get rolling skin instead.
  const own = kind === "projects" ? "wave" : FORM_FOR[kind];
  const form = opening === "chameleon" ? own : opening;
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

  // Not a plain effect: React holds those back until a view transition is over, and the skin would
  // stay on top of the new page.
  useLayoutEffect(() => {
    if (stage === "arrival") show(cueAt("chameleon", findPerch("arrival")));
    if (stage === "composing") show(cueAt(transition, null));
    if (stage !== "page") return;

    const frame = { layout, shot, transition };
    // In the sidebar the first block stands next to the hero, which opens the page.
    const marked = [...document.querySelectorAll<HTMLElement>("[data-block]")].filter(
      (_, index) => layout !== "sidebar" || index !== 1,
    );
    const sideways = layout === "reel";
    // The block that has last crossed the middle of the window is being read. The gaps count too.
    const findReading = () =>
      marked.findLast((element) => {
        const { left, top } = element.getBoundingClientRect();
        return sideways ? left < innerWidth / 2 : top < innerHeight / 2;
      });
    let reading: BlockKind = "hero";
    const observer = new IntersectionObserver(
      () => {
        const kind = (findReading()?.dataset.block ?? "hero") as BlockKind;
        if (kind === reading) return;
        reading = kind;
        show(cueForBlock(kind, frame));
      },
      // Everything before the middle is inside, so a jump over many blocks is noticed as well.
      { rootMargin: sideways ? "0px -50% 0px 100000px" : "100000px 0px -50% 0px" },
    );
    show(cueForBlock("hero", frame));
    for (const element of marked) observer.observe(element);
    return () => observer.disconnect();
  }, [stage, layout, shot, transition, blocks]);
}
