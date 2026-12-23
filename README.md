# Chameleon portfolio

A portfolio with no fixed design. A visitor names a vibe, a model picks the colors, type, layout, order and wording, and the page is built while the answer streams in.

Live: https://mikhail.chameleon-portfolio.workers.dev

React 19.3 with React Compiler, TypeScript 7.1, Vite 8, Three.js, Zod 4, Cloudflare Workers and Workers AI.

## Run

```sh
npm install
npm run dev      # no account needed, pages are composed in the browser
npm run dev:ai   # uses the real model, needs `npx wrangler login`
npm run check    # types, lint, tests, build
npm run deploy   # check, then publish
```

## How a page is made

1. While you type, `shared/composer` recolors the chameleon. No request is sent.
2. On submit, the browser sends the vibe, local hour, weekday, color scheme, device size and motion preference to `/api/compose`. Nothing is stored.
3. `worker/` asks the model for a theme and then blocks, one JSON object at a time. Each is validated alone and forwarded at once.
4. `shared/theme/tokens.ts` fixes any color that would be hard to read.
5. If the model is slow, fails or runs out of quota, the browser composes the rest.

Beyond colors and type, a theme picks how the page is built:

| Choice                             | Values                                | Lives in                                                        |
| ---------------------------------- | ------------------------------------- | --------------------------------------------------------------- |
| `layout`                           | scroll, sidebar, bento, stack, reel   | `src/styles/page.css`, `src/styles/layouts`, `src/page/layouts` |
| `shot`, the framing of the opening | perch, closeup, tiny, terrain, tunnel | `src/styles/shots.css`, `src/scene/useCue.ts`                   |
| `entrance` of the words            | rise, slam, type, drift, swing        | `src/styles/motion.css`                                         |
| `transition` between pages         | sweep, iris, rain                     | `src/scene/forms/wall.ts`                                       |

## The chameleon

Stroke it with the mouse or a finger and it narrows its eyes, changes color and says something. It strolls along its branch, or along the top of a headline. When you tap it, or something near it, it reacts:

| Tap             | What it does                            |
| --------------- | --------------------------------------- |
| The branch      | Turns and walks there                   |
| Its tail        | Rolls it up from the tip and steps away |
| The air near it | Catches a fly with its tongue           |

Ask it a question and `/api/talk` answers from `shared/profile.ts` only. When no model is available, `src/companion/smallTalk.ts` answers by keyword. The conversation is kept in the open tab and nowhere else.

## Where things are

| Folder                    | Job                                                                                    |
| ------------------------- | -------------------------------------------------------------------------------------- |
| `shared/profile.ts`       | The only source of facts. The model picks ids from it.                                 |
| `shared/page`             | The page protocol, and the guard that rejects copy with numbers, links or client names |
| `shared/composer`         | Pages without a model, and the look of the first screen (`resting.ts`)                 |
| `shared/theme`            | Color math and legibility                                                              |
| `shared/talk.ts`          | The protocol of the conversation                                                       |
| `worker`                  | Routes, models, streaming. What the model is told is in `worker/prompts`               |
| `src/app`                 | State of a visit and the stream of updates                                             |
| `src/arrival`, `src/page` | The two screens. One file per block, one stylesheet per block                          |
| `src/scene`               | The 3D chameleon                                                                       |
| `src/companion`           | Its bubble, its memory and what it says                                                |

## How a page changes

1. The skin closes over the window, by one of three transitions: sweep, iris or rain.
2. The visitor's own words stand on it, as large as they fit, until the first blocks are ready.
3. The skin opens the same way, and the new page appears behind it (`src/styles/motion.css`).

Each layout has a stylesheet in `src/styles/layouts`. `tones.css` says which parts trade paper for accent or ink. The form at the bottom steps aside while the visitor scrolls on.

## The 3D scene

React knows two calls: `stage.wear(theme)` and `stage.play(cue)`. The scene reports back what the visitor did to the chameleon and where its mouth is. Behind them:

- `forms/` arranges the same beads into a chameleon, a helix, a wave, an eye that reads along, a mosaic, a tunnel or a wall. To add a form, write one file and list it in `index.ts`.
- `beads/` draws the beads and moves them between forms on the GPU. `Picture.ts` paints the project being read on the mosaic.
- `rig/` holds everything that lives or listens. `Creature.ts` is the animal, built from `Walker`, `Tail`, `Tongue`, `Eyes` and `Petting`. The tail is a chain of joints that bend one after another. `gait.ts` has the numbers of a walk, which the shader shares. The rest is light, pointer, scroll, resolution and placement.

CSS decides where the chameleon sits: it fills the element marked `data-perch`. It gets 13,000 beads, or 6,000 on phones and small machines. With reduced motion nothing moves by itself. Without WebGL the page works as text.

## Cost

Cloudflare's free plan covers static files without limit, 100,000 Worker requests a day and 10,000 Workers AI neurons a day. After that the site keeps working with pages composed in the browser. On the free plan there is no bill to run up.

Change the models in `worker/models.ts`.
