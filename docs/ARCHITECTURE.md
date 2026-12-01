# Mortix Code for Windows — architecture

This document describes how the Windows edition is put together. For install and usage, see the [README](../README.md) and the [user guide](USER_GUIDE.md).

![Architecture overview](images/architecture.png)

An SVG version is in [architecture.svg](architecture.svg). The request-flow diagram is [flow.svg](flow.svg) and [images/how-it-works.png](images/how-it-works.png).

## Goals

- Run a coding agent entirely on a machine you control.
- Prefer a local Ollama daemon; treat cloud providers as optional failover.
- Keep secrets out of the repository.
- Expose two interfaces with the same agent loop: a terminal REPL and a small web dashboard.

## High-level diagram

```mermaid
flowchart TB
  subgraph interfaces [Interfaces]
    CLI[src/index.ts — CLI REPL]
    Web[src/web/server.ts — dashboard on port 3333]
  end
  subgraph core [Agent]
    Loop[src/agent/loop.ts]
    Prompt[src/agent/prompt.ts]
    Skills[src/skills/skill-manager.ts]
  end
  subgraph tools [Tools]
    Files[file-tools]
    Shell[bash-tools]
    REA[rea-tools]
    Media[media-tools]
    WebT[web-tools]
  end
  subgraph llm [Models]
    Router[src/llm/provider-router.ts]
    Catalog[src/llm/models.ts]
    Ollama[Local Ollama]
    Cloud[OpenRouter / Groq / SambaNova / Hugging Face]
  end
  CLI --> Loop
  Web --> Loop
  Loop --> Prompt
  Loop --> Skills
  Loop --> Files
  Loop --> Shell
  Loop --> REA
  Loop --> Media
  Loop --> WebT
  Loop --> Router
  Router --> Catalog
  Router --> Ollama
  Router --> Cloud
```

## Interfaces

### CLI (`src/index.ts`)

The process entry starts configuration, the tool registry, the provider router, and the terminal UI. You can type tasks in a REPL or pass a task as a command-line argument. `mortix.bat` is a thin wrapper that changes to the project directory and runs `node dist/index.js`, forwarding arguments.

### Web dashboard (`src/web/server.ts`)

A small HTTP server serves the chat UI, a model picker, file drop, and live tool traces. It listens on port **3333** and binds **`0.0.0.0`**. Use `http://127.0.0.1:3333`. Do not publish the port: there is no authentication.

## Agent loop

`src/agent/loop.ts` is the shared brain for both interfaces.

1. Build a system prompt (`src/agent/prompt.ts`).
2. Let `src/skills/skill-manager.ts` attach any matching `skills/*/SKILL.md` playbook.
3. Send the conversation to the provider router.
4. If the model requests a tool, run it and feed the result back.
5. Optionally verify or continue until the task is done or a limit is hit.

Skills are markdown, not executable plugins. They only change the instructions the model sees.

## Tools

Registered in `src/tools/index.ts`:

| Module | Responsibility |
| --- | --- |
| `file-tools.ts` | Read, write, edit, list |
| `bash-tools.ts` | `run_command` (Windows-friendly shell) |
| `rea-tools.ts` | Analyze, decompile, inspect, search, CLI passthrough |
| `media-tools.ts` | Image, music, speech helpers |
| `web-tools.ts` | Search, fetch, weather |

The weather tool may use `MORTIX_CITY`, `MORTIX_LAT`, and `MORTIX_LON` from the environment. In this public copy those values are empty placeholders, not a hardcoded city.

## Provider router

`src/llm/provider-router.ts` and `src/llm/models.ts` define the catalog and the failover order.

- **Ollama** is treated as a local OpenAI-compatible endpoint. It is registered with a conventional local placeholder such as `local`, not with a real cloud key and not with a fallback like `getenv(...) or "secret"`.
- **OpenRouter, Groq, SambaNova, and Hugging Face** are registered only when the corresponding environment variable is set.
- If a provider errors or is unreachable, the router can try the next one.

## Configuration

`src/config.ts` loads environment variables from `.env` in the project root or the current working directory, using `dotenv`. Paths are relative; there is no personal user path baked into the public copy.

Workspace files default to `./workspace` unless `MORTIX_WORKSPACE` is set to `(path to your workspace folder)`.

## Runtime data

| Path | Purpose | In git? |
| --- | --- | --- |
| `.env` | Secrets and local settings | No |
| `node_modules/` | Dependencies | No |
| `dist/` | TypeScript build output | No |
| `workspace/` | Agent-generated files | No |
| `uploads/`, logs | Dashboard and runtime artifacts | No |

## Trust boundaries

- The dashboard is a local operator UI, not a multi-user product.
- Shell and REA tools can affect the host. Use them on systems you are allowed to change.
- Model providers receive the prompts and tool traces you send. Prefer local Ollama for sensitive work.
- No API key, personal path, or personal profile belongs in this repository.

## Related files

- [USER_GUIDE.md](USER_GUIDE.md)
- [architecture.svg](architecture.svg)
- [flow.svg](flow.svg)
