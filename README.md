# AI Atlas

![Next.js 16](https://img.shields.io/badge/Next.js-16-111827?logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-087EA4?logo=react&logoColor=white)
![Strict TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-0891B2?logo=tailwindcss&logoColor=white)
![Optional local Ollama](https://img.shields.io/badge/Ollama-optional-000000?logo=ollama&logoColor=white)

**Understand AI. One concept at a time.** AI Atlas is a local textbook. Beginner text leads. Developer notes and a deep dive sit on top of it. The labs run in the browser.

- **Read the map.** Eighty-one lessons across seven modules, each with a familiar example, a named idea, an analogy and its limit, and a knowledge check that explains every choice.
- **Change a lab.** Twenty-eight interactives use the formulas in `src/lib/sim`. Sliders, seeds, and budgets update the explanation on the page.
- **Keep your place.** Completed lessons, bookmarks, recent visits, theme, and learning mode stay in this browser. Search with Command-K or Ctrl-K.

![AI Atlas home. The headline is “Understand AI. One concept at a time.” A continue button sits beside the first lesson, and a four-stage pipeline runs from tokens to the next token.](docs/images/hero.webp)

**The front door.** Start the first lesson, or return to the last one you opened. The strip under the headline is a map of a reply: tokens, vectors, attention, then the next token. It is not a live model.

## Quick start

Use Node.js 22 or later and npm. The textbook, playground, and simulated labs work with Ollama stopped.

```sh
git clone https://github.com/BasuGM/AI-Atlas.git
cd AI-Atlas
npm ci
npm run dev
```

Open [http://127.0.0.1:3000](http://127.0.0.1:3000). `npm run dev` binds to loopback. `npm run build` writes the static site to `out`, and `npm start` serves that folder on loopback.

Settings can check a local Ollama at `127.0.0.1:11434` from the browser. Start it in a separate terminal when you want that check:

```sh
OLLAMA_HOST=127.0.0.1:11434 ollama serve
```

Useful local names, when installed, are `qwen3:0.6b`, `qwen2.5:1.5b`, and `all-minilm`. The check allows one in-flight request, aborts after 20 seconds, and does not accept a different host. On the GitHub Pages copy, the browser may block that HTTP call from an HTTPS page. The check then says it is not connected.

## Screens

### A lesson

![Retrieval-augmented generation in Beginner mode. The path runs from a closing-time question through notes to an answer that quotes 6, with a dashed branch that invents midnight.](docs/images/lesson.webp)

**A lesson draws the path.** Beginner mode on retrieval keeps one example, then shows how a question meets a note. The solid arrows quote that note. The dashed arrow is the answer that makes up a time.

### A lab

![Neural network playground. A small network shows two inputs, two middle neurons, and an output, with sliders and a computed answer of 0.459.](docs/images/lab.webp)

**Change a lab.** Two inputs feed two middle neurons. Moving a slider runs a real forward step, and the answer beside the controls updates.

## Modules

| Module | Lessons | Question the module answers |
| --- | --- | --- |
| [AI and machine learning fundamentals](http://127.0.0.1:3000/learn/fundamentals) | 10 | How can computers learn without a rule for every situation? |
| [Large language models](http://127.0.0.1:3000/learn/llm) | 14 | How does a language model generate an answer one token at a time? |
| [AI application engineering](http://127.0.0.1:3000/learn/engineering) | 13 | How do developers turn models into software? |
| [AI agents and orchestration](http://127.0.0.1:3000/learn/agents) | 10 | How can AI perform a task rather than only answer? |
| [AI infrastructure and performance](http://127.0.0.1:3000/learn/infrastructure) | 12 | What happens on the computer when a model runs? |
| [Production AI engineering](http://127.0.0.1:3000/learn/production) | 12 | How do developers make an application reliable and predictable? |
| [Mathematics made intuitive](http://127.0.0.1:3000/learn/mathematics) | 10 | Which mathematical ideas make modern AI possible? |

A short path starts at [AI, machine learning, and deep learning](http://127.0.0.1:3000/learn/fundamentals/ai-vs-ml-vs-deep-learning), then neural networks, training, tokenization, embeddings, and retrieval. Each lesson has Beginner, Developer, and Deep Dive modes. Beginner is the default and stays at a Grade 6–8 reading level. Deep Dive renders formulas with KaTeX.

## Labs

Open a lab from its lesson or from the [playground](http://127.0.0.1:3000/playground). Featured labs:

| Lab | What you can change |
| --- | --- |
| [Neural network](http://127.0.0.1:3000/playground/neural-network) | Inputs on a tiny network. The page runs a real forward and backward step. |
| [Attention](http://127.0.0.1:3000/playground/attention) | Queries against keys, with an optional causal mask. |
| [Reward maze](http://127.0.0.1:3000/playground/maze) | A grid and a seeded Q-learning run. |
| [Retrieval](http://127.0.0.1:3000/playground/rag) | Chunks, overlap ranking, and a grounded line beside an invented one. |

The same lab component is reused when several lessons share it. Heavy views load in the browser only.

## Reading and the optional model check

```mermaid
flowchart LR
    accTitle: Lesson reading and optional local inference in AI Atlas
    accDescr: Lessons and labs run in the browser from the curriculum and the simulation library. Settings can send one validated request from the browser to Ollama on loopback.
    lesson["Lesson and learning mode"] --> lab["Browser lab"]
    lab --> sim["Formulas in src/lib/sim"]
    settings["Settings check"] --> ollama["Ollama on loopback"]
```

The curriculum never prints a probability, an attention weight, or a chain of thought that the API did not return. The timing sample stops after the first streamed byte and does not show the reply.

<details>
<summary>What stays on this computer</summary>

- **The textbook.** Lessons, glossary entries, and labs are part of the app. They do not call a remote model.
- **Progress.** Completed lessons, bookmarks, up to eight recent visits, theme, and learning mode are saved in this browser under `ai-atlas`. **Reset progress** on Settings clears the learning record and keeps the theme and mode.
- **Optional inference.** The browser talks only to `127.0.0.1:11434`. One request may be in flight. It aborts after 20 seconds.

</details>

## Tech stack

| Layer | Technologies and role |
| --- | --- |
| Web app | Next.js App Router, React, strict TypeScript, and Node.js 22. Dev and production servers bind to `127.0.0.1`. |
| Interface | Tailwind CSS 4, semantic CSS variables, Radix dialog and tooltip, cmdk search, and Lucide icons. Inter and JetBrains Mono load through `next/font`. |
| Curriculum | Typed lessons and a 72-entry glossary. Integrity tests check order, length, one correct choice, feedback on every option, prerequisites, and glossary links. |
| Labs | TypeScript simulations for networks, attention, sampling, clustering, Q-learning, PCA, quantization, and related teaching models. `gpt-tokenizer` (`o200k_base`) splits text in the token inspector. |
| State and validation | Zustand with browser storage for progress. Zod for the progress record and the Ollama request. |
| Verification | `tsc`, ESLint, Vitest, and Playwright with Chromium. GitHub Actions runs the static export, those checks, and a Pages deploy from `main`. |

## Routes

| Route | What to try |
| --- | --- |
| [`/`](http://127.0.0.1:3000/) | Start the first lesson, scan the seven modules, and open a featured lab. |
| [`/learn`](http://127.0.0.1:3000/learn) | Browse modules, then a lesson and its lab. |
| [`/playground`](http://127.0.0.1:3000/playground) | Open any of the twenty-eight labs directly. |
| [`/glossary`](http://127.0.0.1:3000/glossary) | Read a short definition, its analogy, and the limit of that analogy. |
| [`/progress`](http://127.0.0.1:3000/progress) | See completed lessons and jump back in. |
| [`/bookmarks`](http://127.0.0.1:3000/bookmarks) | Return to lessons and labs you marked. |
| [`/settings`](http://127.0.0.1:3000/settings) | Choose theme and learning mode, reset progress, or run the optional Ollama check. |

## Developer notes

<details>
<summary>Commands and verification</summary>

```sh
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Vitest covers the simulation math and curriculum integrity, including the progress schema. Playwright serves the static export on `127.0.0.1:3100` and checks the landing page, a neural-net slider, completion that survives reload, command-palette navigation, and the light theme. On GitHub Actions the browser install is `npx playwright install --with-deps chromium`. Pushes to `main` also upload `out` to GitHub Pages, with `NEXT_PUBLIC_BASE_PATH` taken from the Pages configuration.

</details>

<details>
<summary>Implementation entry points</summary>

- **Curriculum.** [Registry](src/content/registry.ts), [lesson schema](src/lib/curriculum/schema.ts), and [integrity checks](src/lib/curriculum/integrity.ts).
- **Labs.** [Simulation library](src/lib/sim/models.ts) and the experiment views under `src/components/experiments`.
- **Progress.** [Schema](src/lib/progress.ts) and the [browser store](src/stores/learning.ts).
- **Optional Ollama.** [Browser client](src/lib/ollama.ts).

</details>

## Known limitations

- The neural net, classifier, clusters, maze, attention vectors, and math lab use the formulas in `src/lib/sim`. They are small teaching models.
- Word positions on the map are hand-built vectors. Cosine and the PCA picture use those vectors.
- Next-token choices come from a hand-written table. Temperature, top-k, top-p, and the seed act on that table.
- The tokenizer is `gpt-tokenizer`’s `o200k_base`. It is a real tokenizer used here as a stand-in.
- The inference timeline, batching, routing, and token-bucket labs use formulas. They are labeled simulations.
- Agent runs, traces, retrieval notes, and prompt checks are scripted. Keyword overlap is the retrieval score.
- Quantization uses the implemented rounding rules, including E4M3 for the 8-bit float option. PCA’s first axis can point either way along the same line.
- The concurrency cap on Ollama is per open page. Display headings use Inter, because Inter Display is not exposed by `next/font`.

README layout adapted from [TokenLab](https://github.com/BasuGM/Token-Lab).
