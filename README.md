English | [简体中文](./README_zh.md)

# grok-opc-studio

> **Zero-dependency CLI & web workbench turning a solo builder's anti-AI-slop writing & editorial critique SOP into runnable xAI Grok API tools.**
>
> **Live Demo:** https://erhuyangyan-sunny.github.io/grok-opc-studio/ *(zero setup, runs offline in demo mode or live with your own `XAI_API_KEY`)*

Companion executable tool to [`opc-no-burnout-kit`](https://github.com/erhuyangyan-sunny/opc-no-burnout-kit). Pure Node.js ESM (`>= 18.0.0`), zero npm packages to install, works offline in `--demo` mode or live with your `XAI_API_KEY`.

---

## Why I Built This

Most solo builders don't need another pile of generic prompt templates. They lose hours on two concrete bottlenecks:

1. **Drafting weak topics** because AI politely praises every rough idea instead of pushing back.
2. **Editing plastic AI-slop drafts** full of clichés (`delve`, `game-changer`, `seamlessly`, `赋能`, `闭环`, `底层逻辑`, `总而言之`).

`grok-opc-studio` turns two battle-tested markdown specs (`Skill 05` Editorial Critique and `Skill 01` R-C-B-F Anti-AI-Slop Rewrite) into a fast, deterministic linter + runnable **Grok API** workflow.

---

## Features

- **Bilingual AI-Slop Linter (100% Local & Offline)**: Detects Chinese & English buzzwords, cliché openers/closers, stacked `not only... but also` / `不仅……更是……` pivots, hype punctuation, and wall-of-text paragraphs. Returns a 0–100 human-voice score, grade (`A`–`F`), and concrete rewrite fixes.
- **Grok Editorial Critique (`Skill 05`)**: Blunt 4-dimension scorecard (1–5 each), verdict (`Ship Now / Reposition / Kill`), 2 fatal flaws, 3 sharper angles, and 3 anti-hallucination questions only you can answer.
- **Grok Anti-AI-Slop Rewrite (`Skill 01`)**: Automatically feeds linter hits into the R-C-B-F prompt protocol and refuses to invent fake facts (`[NEED FACT: ...]`).
- **X Build-in-Public Thread Builder (`x-angle`)**: Generates a 3-post mini-thread strictly `<= 280` chars per post (safe for free X accounts without X Premium) plus 2 Grok live X-search research prompts.
- **CLI + Static Web Workbench**: Run locally via `grok-opc serve`, or deploy `web/` directly to GitHub Pages / Cloudflare Pages with zero build step.

---

## Quick Start

```bash
git clone https://github.com/erhuyangyan-sunny/grok-opc-studio.git
cd grok-opc-studio

# 1. Lint a draft (offline, zero API key)
node bin/grok-opc.mjs lint "随着AI技术的飞速发展，赋能闭环底层逻辑总而言之至关重要"

# 2. Run Skill 05 editorial critique in offline demo mode
node bin/grok-opc.mjs critique "Why solo builders burn out using AI" --demo

# 3. Generate a free-account-safe X mini-thread (demo mode)
node bin/grok-opc.mjs x-angle "Open-sourced an anti-AI-slop linter for Grok" --demo

# 4. Launch the dark editorial web workbench
npm start
# Open http://127.0.0.1:4173
```

### Live Grok API Mode

```bash
export XAI_API_KEY="xai-your-key-here"
# Optional overrides:
# export XAI_MODEL="grok-3"
# export XAI_BASE_URL="https://api.x.ai/v1"

node bin/grok-opc.mjs critique "Why I stopped collecting AI prompts" --platform x
node bin/grok-opc.mjs rewrite draft.md --voice my-voice-spec.md --platform blog
```

---

## CLI Commands

| Command | Description |
| :--- | :--- |
| `grok-opc lint <text-or-file> [--json]` | Run the deterministic ZH/EN AI-slop linter locally |
| `grok-opc critique <topic> [--platform ...] [--voice <file>] [--lang en\|zh] [--demo] [--json]` | Run the 4-dimension `Skill 05` editorial critique |
| `grok-opc rewrite <text-or-file> [--platform ...] [--voice <file>] [--lang en\|zh] [--demo] [--json]` | Lint + rewrite using the `Skill 01` R-C-B-F protocol |
| `grok-opc x-angle <topic> [--repo <url>] [--demo-url <url>] [--lang en\|zh] [--demo] [--json]` | Generate a 3-post X mini-thread (`<= 280` chars each) + X-search prompts |
| `grok-opc serve [--port 4173]` | Start the local HTTP server & web workbench |

---

## Architecture

```text
grok-opc-studio/
├── bin/grok-opc.mjs          # Zero-dependency CLI entrypoint
├── src/
│   ├── slop-linter.mjs       # Deterministic ZH/EN AI-slop analyzer
│   ├── prompts.mjs           # Skill 05, Skill 01 & x-angle prompt builders
│   ├── grok-client.mjs       # Native-fetch xAI Grok API client + demo outputs
│   └── server.mjs            # Minimal node:http server & /api/lint, /api/run
├── web/
│   ├── index.html            # Static dark editorial workbench (GitHub Pages ready)
│   ├── styles.css            # Zero-CDN responsive styles
│   └── app.js                # Local linter + demo / live Grok browser runner
├── test/suite.test.mjs       # Node built-in test runner suite
└── .github/workflows/ci.yml  # CI matrix (Node 20 & 22)
```

---

## Running Tests

```bash
npm test
```

Uses Node's built-in `node:test` and `node:assert` — zero devDependencies required.

---

## Roadmap

- Add streaming SSE output for live Grok API calls in CLI & web UI
- Add customizable per-user banned phrase lists (`.grokopcrc.json`)
- Integrate live X search grounding via Grok tools for real-time topic pain-point checks

---

## Author & Related Projects

- **Sunny (`erhuyangyan-sunny`)** — Ex-Fortune 500 operations manager & solo OPC builder (10+ yrs commercial content & user growth).
- [`opc-no-burnout-kit`](https://github.com/erhuyangyan-sunny/opc-no-burnout-kit) — Open-source Markdown Skills & SOPs behind this tool
- [`personal-brand-positioning-analysis`](https://github.com/erhuyangyan-sunny/personal-brand-positioning-analysis) — 9-step personal brand positioning & benchmarking SOP

## License

[MIT License](./LICENSE)
