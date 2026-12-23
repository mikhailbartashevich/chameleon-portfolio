import type { Touch } from "../scene/rig/Creature.ts";
import { article, person, projects, roles } from "../../shared/profile.ts";

/** What the chameleon says without a model: when it is touched, and when the free quota is used up. */

const REMARKS: Record<Touch, readonly string[]> = {
  petted: [
    "Oh. Hello.",
    "A little to the left.",
    "Yes. There. That scale.",
    "I change color when I am happy. As you can see.",
    "Mikhail types all day. You have better hands.",
    "Do not stop, I have nowhere to be.",
    "Thousands of scales, and you found the good one.",
  ],
  tail: [
    "That is my tail.",
    "I need that. For balance.",
    "It is a spiral, not a button.",
    "You can have the tail when I am done with it.",
    "Fine. I will stand over here.",
  ],
  fly: [
    "Got it.",
    "Tastes like a missing semicolon.",
    "Fast, for someone who moves like me.",
    "Another bug closed.",
  ],
};
/** It does not talk with its mouth full, or not every time. */
const EVERY: Record<Touch, number> = { petted: 1, tail: 1, fly: 3 };

/** What it says the `count`th time, if anything. Goes through all remarks before one comes back. */
export function remark(touch: Touch, count: number): string | null {
  const lines = REMARKS[touch];
  return count % EVERY[touch] === 0 ? (lines[(count / EVERY[touch]) % lines.length] ?? null) : null;
}

const { harness, pidog, harbor } = projects;
const ANSWERS: readonly (readonly [words: RegExp, answer: string])[] = [
  [
    /contact|email|reach|hire|hiring|available|salary|write to/,
    "Ask him on LinkedIn. The link is on this page, and he reads slower than I blink.",
  ],
  [
    /robot|dog|rover|hardware|hobby|free time/,
    `He built ${pidog.name}: ${pidog.line.toLowerCase()} There is a six-wheel rover too. I keep my distance from both.`,
  ],
  [
    /\bai\b|agent|mcp|llm|model/,
    `At Moss he makes the codebase readable for AI agents. He wrote about it: ${article.title}.`,
  ],
  [
    /project|github|open.?source|side/,
    `Try ${harness.name}. ${harness.line} Or ${harbor.name}: ${harbor.line.toLowerCase()}`,
  ],
  [
    /before|career|experience|history|revolut|worked/,
    `${roles.revolut.company} before Moss, then Sii Poland and EPAM Systems before that. He started in Minsk.`,
  ],
  [/where|live|city|country|warsaw|remote/, `He lives in ${person.place}. I live on this branch.`],
  [
    /stack|react|typescript|skill|tech|language/,
    "Mostly React and TypeScript at work. Swift, Kotlin and Python after hours.",
  ],
  [
    /\byou\b|chameleon|name|real/,
    "I am a chameleon made of beads. Mikhail made me, and an AI dresses me for each visitor.",
  ],
];

export const answerLocally = (question: string): string =>
  ANSWERS.find(([words]) => words.test(question.toLowerCase()))?.[1] ??
  `I do not know that one. I do know he is ${person.role}. Ask me about his work, his projects or his robot dog.`;
