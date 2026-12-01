# Mortix Code for Windows — user guide

This is the longer manual. For a shorter overview, badges, and a command table, start with the [README](../README.md). Architecture details live in [ARCHITECTURE.md](ARCHITECTURE.md).

## 1. What you will have after setup

- A compiled agent in `dist/`
- A private `.env` file that is not committed
- A terminal REPL
- A web dashboard at `http://127.0.0.1:3333`

You can run with **only local Ollama**, or add optional cloud keys later.

## 2. Install Node.js and (optionally) Ollama

1. Install [Node.js 20 or later](https://nodejs.org/). Node.js 22 LTS is a comfortable choice.
2. Confirm the install in PowerShell or Command Prompt:

   ```bat
   node -v
   npm -v
   ```

3. If you want local models, install [Ollama for Windows](https://ollama.com/download), start it, and pull a model:

   ```bat
   ollama pull llama3.2
   ollama list
   ```

   The default URL Mortix Code uses is `http://127.0.0.1:11434`.

## 3. Install Mortix Code

1. Place the project in a folder you control, for example `C:\path\to\project`.
2. Open a terminal in that folder.
3. Install dependencies and compile:

   ```bat
   npm install
   npm run build
   ```

4. Create your environment file:

   ```bat
   copy .env.example .env
   ```

5. Open `.env` in a text editor. For a local-only setup, set:

   ```env
   OLLAMA_URL=http://127.0.0.1:11434
   ```

   Leave every API key empty until you actually need that provider. Placeholders in `.env.example` such as `(your OpenRouter API key)` describe what belongs there; do not paste secrets into a committed file.

## 4. First run — terminal

Start the compiled agent:

```bat
mortix.bat
```

or:

```bat
npm start
```

You should see the terminal UI and the dashboard server coming up. Type a short task, for example:

```text
List the files in this folder and summarize what the project does.
```

Press Enter. The agent may call file tools, then answer in the terminal.

To run a single task and pass it as an argument:

```bat
mortix.bat "Explain the scripts in package.json"
```

Stop the process with `Ctrl+C`.

## 5. First run — dashboard

While the process is running, open a browser on the same machine:

[http://127.0.0.1:3333](http://127.0.0.1:3333)

From the dashboard you can:

- Send a chat task
- Watch tool traces as they happen
- Pick a model from the providers that actually have credentials or a local daemon
- Drop a file for the agent to look at

The HTTP server binds `0.0.0.0` on port `3333`. Prefer `127.0.0.1` and do not forward or publish that port. There is no login screen.

## 6. Daily development loop

If you are editing the TypeScript sources, you can skip the compile step:

```bat
npm run watch
```

This runs `tsx src/index.ts`. For a production-like run, keep using `npm run build` followed by `npm start` or `mortix.bat`.

Generated files usually land in `.\workspace`. Uploads and logs stay on disk and are listed in `.gitignore`. To use another folder, set `MORTIX_WORKSPACE` to `(path to your workspace folder)`.

## 7. Configure providers

Restart the process after any change to `.env`.

### Local Ollama only

Leave cloud keys empty. Keep `OLLAMA_URL` on localhost. The router registers Ollama with a conventional local placeholder, not a cloud credential.

### Optional cloud failover

Fill in only the keys you have:

- `OPENROUTER_API_KEY` — (your OpenRouter API key)
- `GROQ_API_KEY` — (your Groq API key)
- `SAMBANOVA_API_KEY` — (your SambaNova API key)
- `HF_TOKEN` — (your Hugging Face token)

Empty values disable that provider. Never hardcode a key in source.

### Optional extras

- `UNSPLASH_ACCESS_KEY` / `PIXABAY_API_KEY` for image search tools
- `GITHUB_TOKEN` — (your GitHub personal access token)
- `MORTIX_CITY`, `MORTIX_LAT`, `MORTIX_LON` for the weather tool — (your city name), (your latitude), (your longitude)

## 8. Using skills

Markdown playbooks live in `skills/<name>/SKILL.md`. When your task matches a skill (for example a security review or a test-suite request), the skill manager can inject that text into the agent prompt.

Treat those skills as checklists for **authorized** work on projects you own or may test. They are not a go-ahead to scan or attack third-party systems.

You can add your own skill by creating a new folder under `skills/` with a `SKILL.md` file and restarting the agent.

## 9. Tools the agent can call

| Group | Typical actions |
| --- | --- |
| Files | Read, write, edit, and list project files |
| Shell | `run_command` in a PowerShell-friendly environment |
| REA | Analyze, decompile, inspect, search, and pass through a REA CLI if you have one installed |
| Media | Image, music, and speech helpers (extra system tools may be required) |
| Web | Search, fetch a page, and weather |

Review tool output before you accept file changes or run follow-up commands yourself.

## 10. Stopping, updating, and removing

- **Stop:** `Ctrl+C` in the terminal that started the agent.
- **Update dependencies:** `npm install` after you pull changes, then `npm run build`.
- **Remove the app:** delete the project folder. Also delete your `.env` if it lives only there. `node_modules`, `dist`, `workspace`, and logs are local and should not be committed.

## 11. Safety checklist

- [ ] `.env` exists only on your machine and is not committed
- [ ] Dashboard is opened at `http://127.0.0.1:3333`
- [ ] Port `3333` is not published
- [ ] Ollama, if used, is a daemon you control
- [ ] Skills and REA tools are used only on authorized targets
- [ ] You review model-generated edits before you trust them

## 12. Getting more help

- [README.md](../README.md) — installation summary, command reference, FAQ
- [ARCHITECTURE.md](ARCHITECTURE.md) — how the loop and router are built
- [Troubleshooting in the README](../README.md#troubleshooting--faq)
