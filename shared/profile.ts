/** The only source of facts on the site. The model picks ids from here and never restates the facts itself. */

export const person = {
  name: "Mikhail Bartashevich",
  role: "Staff Software Engineer at Moss",
  place: "Warsaw, Poland",
  links: {
    linkedin: "https://www.linkedin.com/in/mikhail-bartashevich/",
    github: "https://github.com/mikhailbartashevich",
  },
} as const;

export interface Role {
  company: string;
  title: string;
  from: string;
  to: string | null;
  place: string;
  detail: string;
  stack: readonly string[];
}

export const roles = {
  "moss-staff": {
    company: "Moss",
    title: "Staff Software Engineer",
    from: "2024-08",
    to: null,
    place: "Warsaw, remote",
    detail:
      "I work on the UI Platform: React and library upgrades, shared infrastructure, legacy cleanup and architecture. I also make our codebase, design system and API contracts easier for AI agents to understand and use reliably.",
    stack: ["React", "TypeScript", "MCP", "styled-components"],
  },
  "moss-senior": {
    company: "Moss",
    title: "Senior Software Engineer",
    from: "2022-04",
    to: "2024-08",
    place: "Remote",
    detail:
      "One of the first frontend engineers. I helped take the product from prototype to an open release, building the web app companies use to manage invoices, purchase requests, teams, roles and reimbursements.",
    stack: ["React", "TypeScript"],
  },
  revolut: {
    company: "Revolut",
    title: "Senior Frontend Engineer",
    from: "2019-07",
    to: "2022-03",
    place: "Kraków, hybrid",
    detail:
      "I built Salary Advance, Revolut's earned wage access product, while its team grew from 3 to more than 10 engineers. Before that I worked on the back office Revolut runs its business with.",
    stack: ["React", "TypeScript"],
  },
  sii: {
    company: "Sii Poland",
    title: "Senior Software Engineer",
    from: "2018-02",
    to: "2019-06",
    place: "Kraków",
    detail: "E-commerce for Cisco, built with AngularJS and TypeScript.",
    stack: ["AngularJS", "TypeScript"],
  },
  "epam-lead": {
    company: "EPAM Systems",
    title: "Development Team Lead",
    from: "2017-01",
    to: "2018-01",
    place: "Kraków",
    detail:
      "I led a development team and mentored engineers on an internal quality assessment tool for a client, Google.",
    stack: ["Team leadership", "Mentoring"],
  },
  "epam-senior": {
    company: "EPAM Systems",
    title: "Senior Software Engineer",
    from: "2013-08",
    to: "2016-12",
    place: "Minsk, then Kraków",
    detail: "Network management interfaces for Infoblox, then the client tool for Google.",
    stack: ["TypeScript", "Java"],
  },
  "epam-engineer": {
    company: "EPAM Systems",
    title: "Software Engineer",
    from: "2010-08",
    to: "2013-07",
    place: "Minsk",
    detail:
      "My first job. I built web interfaces with JavaScript and Java frameworks, talked to customers and reviewed code.",
    stack: ["JavaScript", "Java"],
  },
} as const satisfies Record<string, Role>;

export interface Project {
  name: string;
  line: string;
  detail: string;
  stack: readonly string[];
  url: string;
  icon?: string;
}

const repo = (name: string) => `https://github.com/mikhailbartashevich/${name}`;

export const projects = {
  harness: {
    name: "Harness",
    line: "Turns a Linear issue into a checked GitHub pull request.",
    detail:
      "Coding agents plan and implement the ticket. Harness freezes a verification plan first, runs types, lint and tests, follows CI, and never force-pushes or merges.",
    stack: ["TypeScript", "Node.js", "Codex", "Claude Code"],
    url: repo("harness"),
  },
  pidog: {
    name: "PiDog",
    line: "A robot dog with its own eyes.",
    detail:
      "One monorepo for the Android app, the React control panel, the Raspberry Pi that drives the motors, and a second Raspberry Pi that recognises faces and objects.",
    stack: ["TypeScript", "Python", "Java", "Raspberry Pi"],
    url: repo("pidog"),
    icon: "/icons/pidog.svg",
  },
  "rover-mac": {
    name: "UGV Control for macOS",
    line: "Drive a six-wheel rover without losing your Wi-Fi.",
    detail:
      "Live video, telemetry, game controller support and vision modes. The rover can follow a cat, a dog or a person on its own.",
    stack: ["Swift", "SwiftUI", "Python"],
    url: repo("ugv-rover-mac"),
    icon: "/icons/rover.png",
  },
  "rover-android": {
    name: "UGV Control for Android",
    line: "The same rover, driven with two thumbs.",
    detail:
      "Low-latency video behind frosted glass controls, haptics on the sticks, and a big red stop button.",
    stack: ["Kotlin", "Jetpack Compose"],
    url: repo("ugv-rover-android"),
  },
  harbor: {
    name: "Harbor",
    line: "A native Mac companion for Android devices.",
    detail:
      "Files, apps, shell and Wi-Fi pairing over adb, in a clean interface instead of a terminal full of flags.",
    stack: ["Swift", "SwiftUI", "adb"],
    url: repo("harbor-mac"),
    icon: "/icons/harbor.png",
  },
  padscope: {
    name: "PadScope",
    line: "Finds and fixes stick drift on DualSense controllers.",
    detail:
      "Diagnostics, guided center calibration and a separate profile for every controller. In English and Russian.",
    stack: ["Swift", "SwiftUI", "IOKit"],
    url: repo("PadScope"),
    icon: "/icons/padscope.png",
  },
  "rtkq-benchmark": {
    name: "RTK Query benchmark",
    line: "A hard React exercise for coding agents.",
    detail:
      "Concurrent optimistic updates across tenants, checked against every order in which overlapping requests can finish or fail.",
    stack: ["React", "TypeScript", "RTK Query"],
    url: repo("harness-react-rtkq"),
  },
} as const satisfies Record<string, Project>;

export const notes = {
  platform:
    "I build frontend systems that many engineers share: React and TypeScript foundations, library upgrades, shared infrastructure and the slow removal of legacy code.",
  "ai-enablement":
    "At Moss I drive AI enablement. Agents write better code when the design system, API contracts and conventions are readable to them, so I make those things readable.",
  product:
    "I like the early part, when a product is still a prototype. At Moss and at Revolut I worked closely with product people to turn one into something customers rely on.",
  mentoring:
    "I help define frontend standards and mentor engineers. I have led a development team, and I stay hands-on.",
  hardware:
    "After work I write native apps for things that move: a robot dog, a six-wheel rover, game controllers that drift.",
  origin:
    "I studied information security in Minsk, started at EPAM in 2010, moved to Kraków, and now live in Warsaw.",
} as const satisfies Record<string, string>;

export const skills = {
  react: "React",
  typescript: "TypeScript",
  javascript: "JavaScript",
  angular: "Angular",
  redux: "Redux",
  "react-query": "React Query",
  mcp: "MCP",
  "ai-agents": "AI agents",
  "design-systems": "Design systems",
  storybook: "Storybook",
  vite: "Vite",
  threejs: "Three.js",
  "github-actions": "GitHub Actions",
  datadog: "Datadog",
  swiftui: "SwiftUI",
  kotlin: "Kotlin",
  "raspberry-pi": "Raspberry Pi",
  mentoring: "Mentoring",
} as const satisfies Record<string, string>;

export const quote = {
  text: "Mikhail is a superstar Product Web Engineer. We built Revolut's Earned Wage Access product together.",
  by: "Kheng Boon Pek",
  title: "Head of Engineering, Revolut",
} as const;

export const article = {
  title: "Building an AI-Ready Frontend Architecture at Moss",
  detail:
    "How we made AI-generated frontend code more reliable by giving agents API, UI and Figma context over MCP.",
  url: "https://medium.com/mossfinance/building-an-ai-ready-frontend-architecture-at-moss-b39e06abcfb7",
} as const;

export type RoleId = keyof typeof roles;
export type ProjectId = keyof typeof projects;
export type NoteId = keyof typeof notes;
export type SkillId = keyof typeof skills;
