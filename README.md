<p align="center">
  <img src="docs/images/logo.png" alt="Mortix Code logo" width="160">
</p>

# Mortix Code for Windows

A local TypeScript coding agent for Windows. It gives you a terminal REPL, a web dashboard, a tool loop that can read and edit files, run commands, inspect binaries, and search the web, plus multi-provider LLM failover with a local Ollama endpoint first.

[![License: MIT](https://img.shields.io/badge/License-MIT-00d4ff.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node.js](https://img.shields.io/badge/Node.js-20+-339933.svg?logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Platform](https://img.shields.io/badge/platform-Windows-0078D6.svg?logo=windows&logoColor=white)](#requirements)
[![LLM](https://img.shields.io/badge/LLM-Ollama%20%2B%20optional%20cloud-7cffb0.svg)](#configuration)

<p align="center">
  <img src="docs/images/hero-banner.png" alt="Mortix Code for Windows — hero banner">
</p>

## Table of contents

- [Overview](#overview)
- [Features](#features)
- [Screenshots](#screenshots)
- [Architecture](#architecture)
- [How it works](#how-it-works)
- [Project structure](#project-structure)
- [Requirements](#requirements)
- [Installation](#installation)
- [Configuration](#configuration)
- [Usage](#usage)
  - [Quick start](#quick-start)
  - [Command and script reference](#command-and-script-reference)
- [Troubleshooting / FAQ](#troubleshooting--faq)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)
- [Disclaimer](#disclaimer)
- [Further reading](#further-reading)

## Overview

Mortix Code is a small, self-hosted coding agent you run on your own Windows machine. You talk to it from a terminal or from a browser dashboard on port `3333`. The agent plans a task, calls tools, checks the result, and can fail over across language-model providers if one endpoint is down.

The default model path is a **local Ollama** daemon at `http://127.0.0.1:11434`. Cloud providers (OpenRouter, Groq, SambaNova, Hugging Face) are optional. API keys are read only from a local `.env` file or from the process environment. This repository ships `.env.example` with names and placeholders, not secrets.

A longer, step-by-step walkthrough lives in [docs/USER_GUIDE.md](docs/USER_GUIDE.md). The design is described in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Features

- **Terminal REPL** — interactive prompt, or a one-shot task passed as an argument.
- **Web dashboard** — chat, model picker, file drop, and live tool traces at `http://127.0.0.1:3333`.
- **Tool loop** — files (read, write, edit, list), shell (`run_command`, PowerShell-friendly), REA inspect/decompile tools, media helpers, and web search/fetch/weather.
- **Skills** — 19 markdown playbooks under `skills/*/SKILL.md` that the agent can inject when a task matches (security review, refactor, tests, and similar). Use them only on systems you are authorized to work on.
- **Provider router** — local Ollama is always registered with a conventional local placeholder, not a cloud credential. Cloud keys come from environment variables and enable failover.
- **Workspace** — generated files land in `./workspace` under the project (or `(path to your workspace folder)` via `MORTIX_WORKSPACE`).

## Screenshots

Hero banner, architecture map, and request-flow infographic:

<p align="center">
  <img src="docs/images/hero-banner.png" alt="Hero banner for Mortix Code Windows" width="900">
</p>

<p align="center">
  <img src="docs/images/architecture.png" alt="Architecture diagram for Mortix Code Windows" width="900">
</p>

<p align="center">
  <img src="docs/images/how-it-works.png" alt="How a task runs in Mortix Code Windows" width="900">
</p>

The same diagrams are also available as SVG: [docs/architecture.svg](docs/architecture.svg) and [docs/flow.svg](docs/flow.svg).

## Architecture

```mermaid
flowchart LR
  You[You] --> CLI[CLI REPL]
  You --> Web[Web dashboard :3333]
  CLI --> Loop[Agent loop]
  Web --> Loop
  Loop --> Skills[Skills]
  Loop --> Tools[File / shell / REA / media / web]
  Loop --> Router[Provider router]
  Router --> Ollama[Local Ollama]
  Router --> Cloud[Optional cloud providers]
```

At a glance:

| Layer | Path | Role |
| --- | --- | --- |
| CLI entry | `src/index.ts` | Starts the REPL and the web server |
| Dashboard | `src/web/server.ts` | HTTP UI on port `3333` (binds `0.0.0.0`; use `127.0.0.1`) |
| Agent loop | `src/agent/loop.ts` | Prompt, tools, verification |
| Skills | `src/skills/skill-manager.ts` | Loads `skills/*/SKILL.md` |
| Tools | `src/tools/` | File, shell, REA, media, web |
| Router | `src/llm/provider-router.ts` | Model catalog and failover |
| Config | `src/config.ts` | Loads `.env` from the project or the current directory |

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for the full write-up.

## How it works

1. You send a task from the CLI or the dashboard.
2. Matching skills attach extra instructions from `SKILL.md` files.
3. The agent loop plans work and calls tools (files, shell, REA, media, web).
4. The provider router talks to the selected model, then fails over if needed.
5. The answer streams back to the terminal and the live UI.

<p align="center">
  <img src="docs/images/how-it-works.png" alt="Five-step request flow" width="900">
</p>

## Project structure

```text
.
├── mortix.bat              # Windows launcher (runs node dist/index.js)
├── package.json            # npm scripts and dependencies
├── tsconfig.json
├── .env.example            # Variable names and placeholders only
├── LICENSE                 # MIT, Copyright (c) 2026 GH05TDR1V3R
├── src/
│   ├── index.ts            # CLI entry
│   ├── config.ts           # Environment loading
│   ├── agent/              # Loop and system prompt
│   ├── llm/                # Model catalog and provider router
│   ├── skills/             # Skill loader
│   ├── tools/              # File, shell, REA, media, web tools
│   ├── ui/                 # Terminal rendering
│   └── web/                # Dashboard server
├── skills/                 # SKILL.md playbooks
├── assets/                 # Optional bundled audio
└── docs/
    ├── USER_GUIDE.md
    ├── ARCHITECTURE.md
    ├── architecture.svg
    ├── flow.svg
    └── images/             # Logo, banner, and infographics
```

## Requirements

- **Windows 10 or later**
- **Node.js 20 or later** (Node.js 22 LTS recommended)
- **npm** (comes with Node.js)
- **Optional but recommended:** [Ollama](https://ollama.com) running locally, with at least one model pulled (for example `ollama pull llama3.2`)
- **Optional:** API keys for OpenRouter, Groq, SambaNova, or Hugging Face if you want cloud failover
- **Optional:** Git, plus extra CLI tools if you use the REA or media skills (for example a decompiler or `ffmpeg` on your PATH)

## Installation

1. Install [Node.js 20+](https://nodejs.org/) and, if you want local models, [Ollama](https://ollama.com).
2. Copy this project to a folder you control, for example `C:\path\to\project`.
3. Open a terminal in that folder and install dependencies:

   ```bat
   npm install
   npm run build
   ```

4. Create your private config file (this file is gitignored):

   ```bat
   copy .env.example .env
   ```

5. Edit `.env` and fill in only what you use. For a local-only setup, you can leave every key empty and set `OLLAMA_URL=http://127.0.0.1:11434`.
6. Start the agent with `mortix.bat` or `npm start`. Open `http://127.0.0.1:3333` for the dashboard.

Do not commit `.env`. Do not publish port `3333` to a public network; the dashboard has no login.

## Configuration

All settings are environment variables. Copy `.env.example` to `.env` and replace placeholders.

| Variable | Purpose |
| --- | --- |
| `OLLAMA_URL` | Local Ollama base URL. Default: `http://127.0.0.1:11434` |
| `OPENROUTER_API_KEY` | (your OpenRouter API key) — optional |
| `GROQ_API_KEY` | (your Groq API key) — optional |
| `SAMBANOVA_API_KEY` | (your SambaNova API key) — optional |
| `HF_TOKEN` | (your Hugging Face token) — optional |
| `UNSPLASH_ACCESS_KEY` | (your Unsplash access key) — optional |
| `PIXABAY_API_KEY` | (your Pixabay API key) — optional |
| `MORTIX_CITY` | (your city name) — optional, used by the weather tool |
| `MORTIX_LAT` | (your latitude) — optional |
| `MORTIX_LON` | (your longitude) — optional |
| `GITHUB_TOKEN` | (your GitHub personal access token) — optional |
| `MORTIX_WORKSPACE` | (path to your workspace folder) — optional; defaults to `./workspace` |

`src/config.ts` looks for `.env` in the project root and in the current working directory. There is no hardcoded personal path in the public copy.

## Usage

### Quick start

```bat
npm install
npm run build
copy .env.example .env
REM edit .env, then:
mortix.bat
```

Or:

```bat
npm start
```

Then:

- Type a task in the terminal and press Enter, or
- Open [http://127.0.0.1:3333](http://127.0.0.1:3333) and use the dashboard, or
- Pass a one-shot task: `node dist\index.js "Summarize the files in this folder"`

To develop without a separate build step:

```bat
npm run watch
```

That runs `tsx src/index.ts` and still serves the dashboard.

### Command and script reference

| Command | What it does |
| --- | --- |
| `npm install` | Install Node.js dependencies into `node_modules/` |
| `npm run build` | Compile TypeScript with `tsc` into `dist/` |
| `npm start` | Run the compiled agent: `node dist/index.js` |
| `npm run dev` | Same as `npm start` (compiled `dist/index.js`) |
| `npm run watch` | Run the TypeScript entry directly with `tsx` (no prior build required) |
| `mortix.bat` | Windows launcher: changes to the script directory and runs `node dist/index.js`, forwarding any arguments |
| `mortix.bat "your task"` | One-shot task through the launcher |
| `node dist\index.js` | Same as `npm start` |
| `node dist\index.js "your task"` | One-shot task, then the process follows the same agent loop |
| `npx tsc --noEmit` | Typecheck without writing `dist/` |

**While the agent is running**

| Action | Where |
| --- | --- |
| Interactive chat | Terminal REPL |
| Dashboard | `http://127.0.0.1:3333` (do not expose this port) |
| Pick a model | Dashboard model picker, or whatever the router selects from your configured providers |
| Drop a file | Dashboard file drop; uploads stay on disk under the project and are gitignored |
| Stop | `Ctrl+C` in the terminal |

The `package.json` `bin` field names a `mortix` command that points at `./dist/index.js`. This Windows copy is meant to be started with `mortix.bat` or `npm start`. You can also run `npm link` yourself if you want a global `mortix` command.

## Troubleshooting / FAQ

**The dashboard does not open.** Confirm the process is running and visit `http://127.0.0.1:3333`, not a LAN or public IP. The server binds `0.0.0.0` so the port can be reached on the machine, but you should treat it as a local tool and not publish it.

**Ollama models do not appear, or every request fails.** Start the Ollama app or service, run `ollama list`, and pull a model. Check `OLLAMA_URL` in `.env`. It should be `http://127.0.0.1:11434` unless you intentionally run Ollama on another local port.

**Cloud providers are skipped.** Empty keys are ignored. Paste the key into `.env` (no quotes needed in most cases), save the file, and restart the process.

**`npm start` or `mortix.bat` fails with a missing file.** Run `npm run build` first so `dist/index.js` exists. Use `npm run watch` if you want to skip that step during development.

**The weather tool uses the wrong place.** Set `MORTIX_CITY`, and optionally `MORTIX_LAT` / `MORTIX_LON`, in `.env`. Leave them empty if you do not need weather.

**Can I point Ollama at another host?** Only if you control that host. Do not put a personal or third-party IP in the public repo or in a committed file. Keep it in your private `.env`.

**Are the security skills exploits?** No. They are markdown checklists for authorized review, refactor, and test work. Do not use them against systems you do not own or are not allowed to test.

**Where do generated files go?** `./workspace` under the project, unless you set `MORTIX_WORKSPACE` to `(path to your workspace folder)`.

## Roadmap

- Hardening the dashboard (localhost-only bind option, optional access control)
- Richer Windows installer and a documented `npm link` path
- Clearer model-health status in the UI
- More conservative defaults around shell and REA tools
- Extra tests around the provider router and config loading

Ideas and patches are welcome; see [Contributing](#contributing).

## Contributing

1. Keep secrets and personal data out of the tree. Use `.env.example` placeholders such as `(your API key)`.
2. Prefer English for user-facing text, comments in new code, and documentation.
3. Do not weaken the provider router so that a real key is hardcoded as a fallback.
4. Open a pull request with a short description of the change and how you tested it.

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE).

Copyright (c) 2026 GH05TDR1V3R

## Disclaimer

This software is provided "as is", without warranty of any kind. It can run shell commands, read and write files, and call external APIs with whatever credentials you place in `.env`. You are responsible for how you run it, which keys you add, and which systems you point it at.

The dashboard is unauthenticated. Do not expose port `3333` to an untrusted network.

The bundled skills and REA tools are only for work you are authorized to perform. Do not use this project to attack, probe, or access systems without permission.

Model output can be wrong. Review every change before you rely on it.

## Further reading

- [docs/USER_GUIDE.md](docs/USER_GUIDE.md) — fuller step-by-step manual
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — design of the loop, tools, and router
- [docs/architecture.svg](docs/architecture.svg) / [docs/images/architecture.png](docs/images/architecture.png)
- [docs/flow.svg](docs/flow.svg) / [docs/images/how-it-works.png](docs/images/how-it-works.png)
