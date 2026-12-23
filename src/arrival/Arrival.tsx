import { useEffect, useState } from "react";
import { LONGEST_VIBE } from "../../shared/page/spec.ts";
import { person } from "../../shared/profile.ts";
import { describeVisitor } from "../app/visitor.ts";
import type { Visitor } from "../app/visitor.ts";
import { Headline } from "../ui/Headline.tsx";
import { ProfileLinks } from "../ui/ProfileLinks.tsx";
import { LineForm } from "../ui/LineForm.tsx";

const EXAMPLES = [
  "I'm hiring, two minutes",
  "Fellow engineer",
  "Quiet Sunday, tea",
  "Arcade at midnight",
  "Punk",
];
const PREVIEW_DELAY = 220;

interface ArrivalProps {
  visitor: Visitor;
  onPreview: (vibe: string) => void;
  onCompose: (vibe: string) => void;
  onTalk: () => void;
}

export function Arrival({ visitor, onPreview, onCompose, onTalk }: ArrivalProps) {
  const [vibe, setVibe] = useState("");
  const [hovered, setHovered] = useState<string | null>(null);
  const shown = hovered ?? vibe;

  // The chameleon answers while you type. The model is asked only on submit.
  useEffect(() => {
    const timer = setTimeout(onPreview, PREVIEW_DELAY, shown);
    return () => clearTimeout(timer);
  }, [shown, onPreview]);

  return (
    <main className="arrival">
      <header className="masthead">
        <p>{person.name}</p>
        <ProfileLinks />
      </header>
      <div className="perch" data-perch="arrival" data-branch="both" />
      <Headline>What’s your vibe?</Headline>
      <div className="ask">
        <p>
          I’m a staff frontend engineer in Warsaw, and this portfolio has no fixed design. Tell it
          your mood, or why you came, and it makes a page for you.
        </p>
        <LineForm
          label="Your vibe"
          placeholder="rainy, a bit nostalgic"
          action={vibe.trim() ? "Make my page" : "Surprise me"}
          value={vibe}
          maxLength={LONGEST_VIBE}
          onChange={setVibe}
          onSubmit={onCompose}
        />
        <ul className="examples" aria-label="Examples">
          {EXAMPLES.map((example) => (
            <li key={example}>
              <button
                type="button"
                onClick={() => onCompose(example)}
                onPointerEnter={() => setHovered(example)}
                onPointerLeave={() => setHovered(null)}
              >
                {example}
              </button>
            </li>
          ))}
        </ul>
        <p className="signals">
          It can also see: {describeVisitor(visitor)}.
          <br />
          Pet the chameleon, or{" "}
          <button type="button" className="aside-action" onClick={onTalk}>
            ask it about me
          </button>
          .
        </p>
      </div>
    </main>
  );
}
