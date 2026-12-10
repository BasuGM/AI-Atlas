# AI Atlas

A local textbook for learning AI one concept at a time. Beginner text leads. Developer notes and the deep dive sit on top of it. The labs run in the browser.

## Run

```bash
npm install
npm run dev
```

The dev server and `npm start` bind to `127.0.0.1`. Open [http://127.0.0.1:3000](http://127.0.0.1:3000).

```bash
npm test
npm run build
npm run test:e2e
```

End-to-end tests start the production server on `127.0.0.1:3100`. Install the Playwright browser once with `npx playwright install chromium`.

## Ollama is optional

Every lesson, the playground, and the simulated labs work with Ollama stopped. Settings can check a local Ollama at `127.0.0.1:11434` for a model list, a short generation, an embedding length, and one first-byte timing sample. The adapter allows one in-flight request, aborts after 20 seconds, and does not accept a different host. Useful local names, when installed, are `qwen3:0.6b`, `qwen2.5:1.5b`, and `all-minilm`.

The curriculum never prints a probability, an attention weight, or a chain of thought that the API did not return. The timing sample stops after the first streamed byte and does not show the reply.

## What is simulated

These outputs are teaching tools, labeled Simulated in the lab:

- The neural net, classifier, clusters, maze, attention vectors, and math lab use the formulas in `src/lib/sim`. They are small models, not a trained language model.
- Word positions on the map are hand-built vectors. Cosine and the PCA picture use those vectors. They are not embeddings from a trained model.
- Next-token choices come from a hand-written table. Temperature, top-k, top-p, and the seed act on that table.
- The tokenizer is `gpt-tokenizer`’s default `o200k_base`. It is a real tokenizer and a stand-in, not the tokenizer of every model you might run.
- The inference timeline, batching, routing, and token-bucket labs use formulas. They are not measurements of your machine.
- Agent runs, traces, retrieval notes, and prompt checks are scripted. Keyword overlap is not semantic search over a corpus.
- Quantization uses the implemented rounding rules, including E4M3 for the 8-bit float option. PCA’s first axis can point either way along the same line.
- The concurrency cap on Ollama is per server process.

## Fonts

Inter Display is not exposed by `next/font`. Display headings use Inter with tighter tracking. JetBrains Mono is used for numbers.
