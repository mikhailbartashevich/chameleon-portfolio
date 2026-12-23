import { useLayoutEffect, useRef, useState, ViewTransition } from "react";
import { Arrival } from "../arrival/Arrival.tsx";
import { anchorTo } from "../companion/anchor.ts";
import { Bubble } from "../companion/Bubble.tsx";
import { useCompanion } from "../companion/useCompanion.ts";
import { Page } from "../page/Page.tsx";
import { SceneCanvas } from "../scene/SceneCanvas.tsx";
import { applyTheme } from "../theme/applyTheme.ts";
import { Composing } from "./Composing.tsx";
import { useComposer } from "./useComposer.ts";
import { readVisitor } from "./visitor.ts";

export function App() {
  const [visitor] = useState(readVisitor);
  const { stage, theme, blocks, author, complete, vibe, preview, compose } = useComposer(visitor);
  const companion = useCompanion(theme.mood);
  const bubble = useRef<HTMLElement>(null);
  useLayoutEffect(() => applyTheme(theme), [theme]);

  // A new page deserves to be seen before anyone talks over it.
  const change = (vibe: string) => {
    companion.leave();
    void compose(vibe);
  };

  return (
    <>
      <SceneCanvas
        theme={theme}
        stage={stage}
        blocks={blocks}
        visitor={visitor}
        attention={companion.attention}
        audience={{
          onTouched: companion.feel,
          onMouth: (mouth) => {
            if (bubble.current) anchorTo(bubble.current, mouth);
          },
        }}
      />
      {stage === "arrival" && (
        <ViewTransition exit="fade" default="none">
          <Arrival
            visitor={visitor}
            onPreview={preview}
            onCompose={change}
            onTalk={companion.listen}
          />
        </ViewTransition>
      )}
      {stage === "composing" && (
        <ViewTransition enter="fade" exit="fade" default="none">
          <Composing vibe={vibe} />
        </ViewTransition>
      )}
      {stage === "page" && (
        <ViewTransition enter="fade" exit="fade" default="none">
          <Page
            theme={theme}
            blocks={blocks}
            author={author}
            complete={complete}
            onCompose={change}
            onTalk={companion.listen}
          />
        </ViewTransition>
      )}
      <Bubble ref={bubble} companion={companion} />
    </>
  );
}
