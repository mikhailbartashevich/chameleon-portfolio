import { useEffect, useEffectEvent, useRef } from "react";
import type { Block, Theme } from "../../shared/page/spec.ts";
import type { Stage as AppStage } from "../app/useComposer.ts";
import type { Visitor } from "../app/visitor.ts";
import type { Audience, Cue, Stage } from "./Stage.ts";
import { useCue } from "./useCue.ts";

const FEW_CORES = 4;

interface SceneCanvasProps {
  theme: Theme;
  stage: AppStage;
  blocks: readonly Block[];
  visitor: Visitor;
  audience: Audience;
}

/** Loads the 3D scene after the text is on screen. Without WebGL the page simply does without it. */
export function SceneCanvas({ theme, stage, blocks, visitor, audience }: SceneCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<Stage>(undefined);
  /** What the scene should show as soon as it is ready. */
  const wanted = useRef<{ theme: Theme; cue?: Cue }>({ theme });
  const { calm, device } = visitor;

  const onPetted = useEffectEvent(audience.onPetted);
  const onMouth = useEffectEvent(audience.onMouth);

  useCue(stage, theme, blocks, (cue) => {
    wanted.current.cue = cue;
    scene.current?.play(cue);
  });

  useEffect(() => {
    wanted.current.theme = theme;
    scene.current?.wear(theme);
  }, [theme]);

  useEffect(() => {
    let cancelled = false;
    const start = async () => {
      const { Stage } = await import("./Stage.ts");
      if (cancelled || !canvas.current) return;
      const created = new Stage(canvas.current, {
        calm,
        audience: { onPetted: () => onPetted(), onMouth: (mouth) => onMouth(mouth) },
        light: device === "phone" || navigator.hardwareConcurrency <= FEW_CORES,
      });
      scene.current = created;
      created.wear(wanted.current.theme);
      if (wanted.current.cue) created.play(wanted.current.cue);
    };
    start().catch((error: unknown) => console.warn("The 3D scene could not start.", error));
    return () => {
      cancelled = true;
      scene.current?.dispose();
      scene.current = undefined;
    };
  }, [calm, device]);

  return <canvas ref={canvas} className="scene" aria-hidden="true" />;
}
