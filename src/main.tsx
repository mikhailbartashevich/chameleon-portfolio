import "@fontsource-variable/bricolage-grotesque/index.css";
import "@fontsource-variable/hanken-grotesk/index.css";
import "./styles/index.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { restingTheme } from "../shared/composer/index.ts";
import { App } from "./app/App.tsx";
import { readVisitor } from "./app/visitor.ts";
import { applyTheme } from "./theme/applyTheme.ts";

/** Colors are set before the first paint. Transitions start only after it, see [data-ready] in the styles. */
function paintFirstFrame(): void {
  applyTheme(restingTheme(readVisitor()));
  requestAnimationFrame(() =>
    requestAnimationFrame(() => document.documentElement.setAttribute("data-ready", "")),
  );
}

paintFirstFrame();
createRoot(document.getElementById("root") as HTMLElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
