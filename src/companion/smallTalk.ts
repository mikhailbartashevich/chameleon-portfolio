import { article, person, projects, roles } from "../../shared/profile.ts";

/** What the chameleon says without a model: when it is petted, and when the free quota is used up. */

const REMARKS = [
  "Oh. Hello.",
  "A little to the left.",
  "Yes. There. That scale.",
  "I change color when I am happy. As you can see.",
  "Mikhail types all day. You have better hands.",
  "Do not stop, I have nowhere to be.",
  "Thousands of scales, and you found the good one.",
] as const;

/** Goes through all remarks before one comes back. */
export const remark = (count: number): string => REMARKS[count % REMARKS.length] as string;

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
