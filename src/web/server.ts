import http from 'http';
import os from 'os';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { AgentLoop } from '../agent/loop.js';
import { ProviderRouter } from '../llm/provider-router.js';
import { SkillManager } from '../skills/skill-manager.js';
import { FREE_MODELS, refreshLocalModels } from '../llm/models.js';
import { config as mortixConfig } from '../config.js';
import { config, getAvailableProviders } from '../config.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function getLocalIpAddress(): string {
  const interfaces = os.networkInterfaces();
  for (const devName of Object.keys(interfaces)) {
    const ifaceList = interfaces[devName];
    if (!ifaceList) continue;
    for (const iface of ifaceList) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1';
}

export class MortixWebServer {
  private server: http.Server | null = null;
  private port: number;
  private agent: AgentLoop;
  private router: ProviderRouter;
  private skillManager: SkillManager;
  private uploadsDir: string;

  constructor(agent: AgentLoop, router: ProviderRouter, skillManager: SkillManager, port: number = 3333) {
    this.agent = agent;
    this.router = router;
    this.skillManager = skillManager;
    this.port = parseInt(process.env.MORTIX_PORT || String(port), 10);
    this.uploadsDir = path.resolve(process.cwd(), 'uploads');
    if (!fs.existsSync(this.uploadsDir)) {
      try {
        fs.mkdirSync(this.uploadsDir, { recursive: true });
      } catch {}
    }
  }

  public async start(): Promise<{ port: number; localUrl: string; lanUrl: string }> {
    const lanIp = getLocalIpAddress();

    return new Promise((resolve, reject) => {
      this.server = http.createServer(async (req, res) => {
        // Habilitar CORS
        res.setHeader('Access-Control-Allow-Origin', '*');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Filename');

        if (req.method === 'OPTIONS') {
          res.writeHead(200);
          res.end();
          return;
        }

        const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
        const pathname = url.pathname;

        try {
          // --- RUTAS DE API ---
          if (pathname === '/api/status') {
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(
              JSON.stringify({
                status: 'online',
                lanIp,
                port: this.port,
                localUrl: `http://localhost:${this.port}`,
                lanUrl: `http://${lanIp}:${this.port}`,
                activeProviders: getAvailableProviders(),
                currentModel: this.router.getSelectedModel(),
                skillsCount: this.skillManager.getAllSkills().length,
              })
            );
            return;
          }

          if (pathname === '/api/models') {
            await refreshLocalModels(mortixConfig.ollamaLocalUrl);
            const activeProviders = new Set(this.router.getActiveProviders());
            const modelsList = FREE_MODELS.map((m) => ({
              ...m,
              isAvailable: activeProviders.has(m.provider),
              isSelected: m.id === this.router.getSelectedModel(),
            }));
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify(modelsList));
            return;
          }

          if (pathname === '/api/skills') {
            const skills = this.skillManager.getAllSkills().map((s) => ({
              name: s.name,
              description: s.description,
              category: s.category,
            }));
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify(skills));
            return;
          }

          if (pathname === '/api/set-model' && req.method === 'POST') {
            const body = await this.readJsonBody(req);
            if (body && body.modelId) {
              this.router.setSelectedModel(body.modelId);
              res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
              res.end(JSON.stringify({ success: true, selectedModel: body.modelId }));
            } else {
              res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
              res.end(JSON.stringify({ error: 'Falta modelId' }));
            }
            return;
          }

          if (pathname === '/api/clear' && req.method === 'POST') {
            this.agent.reset();
            res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(JSON.stringify({ success: true, message: 'Sesión reiniciada con éxito.' }));
            return;
          }

          // Subida de archivos (Binarios, .exe, .elf, .sol, .asar, código, etc.)
          if (pathname === '/api/upload' && req.method === 'POST') {
            const filenameParam = url.searchParams.get('name') || (req.headers['x-filename'] as string) || `upload_${Date.now()}.bin`;
            const sanitizedName = path.basename(decodeURIComponent(filenameParam));
            const targetPath = path.join(this.uploadsDir, sanitizedName);

            const fileStream = fs.createWriteStream(targetPath);
            req.pipe(fileStream);

            fileStream.on('finish', () => {
              const stats = fs.statSync(targetPath);
              res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
              res.end(
                JSON.stringify({
                  success: true,
                  filename: sanitizedName,
                  path: targetPath,
                  sizeBytes: stats.size,
                })
              );
            });

            fileStream.on('error', (err) => {
              res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
              res.end(JSON.stringify({ error: err.message }));
            });
            return;
          }

          // Chat streaming con SSE (Server-Sent Events)
          if (pathname === '/api/chat' && req.method === 'POST') {
            const body = await this.readJsonBody(req);
            const prompt = body?.prompt;
            const attachedFiles = body?.attachedFiles || [];

            if (!prompt && (!attachedFiles || attachedFiles.length === 0)) {
              res.writeHead(400, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: 'El prompt no puede estar vacío.' }));
              return;
            }

            // Preparar respuesta SSE
            res.writeHead(200, {
              'Content-Type': 'text/event-stream; charset=utf-8',
              'Cache-Control': 'no-cache, no-transform',
              Connection: 'keep-alive',
            });

            const sendEvent = (event: string, data: any) => {
              res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
            };

            // Construir el prompt completo si hay archivos adjuntos
            let finalPrompt = prompt || '';
            if (attachedFiles.length > 0) {
              const filesInfo = attachedFiles.map((f: any) => `* Archivo adjunto: "${f.path}" (${f.filename}, ${f.sizeBytes} bytes)`).join('\n');
              finalPrompt = `[ARCHIVOS ADJUNTADOS POR EL USUARIO EN EL DASHBOARD]\n${filesInfo}\n\n[INSTRUCCIÓN DEL USUARIO]:\n${finalPrompt || 'Por favor, inspecciona y analiza el/los archivos adjuntos.'}`;
            }

            sendEvent('status', { message: 'Iniciando agente Mortix Code...' });

            try {
              await this.agent.runTask(finalPrompt, {
                onSkillMatch: (skills) => {
                  sendEvent('skill', { skills });
                },
                onIteration: (iter) => {
                  sendEvent('iteration', { iteration: iter });
                },
                onThinking: (msg) => {
                  sendEvent('thinking', { message: msg });
                },
                onStreamChunk: (chunk) => {
                  sendEvent('delta', { chunk });
                },
                onToolCall: (name, args) => {
                  sendEvent('tool_call', { name, args });
                },
                onToolResult: (name, result) => {
                  sendEvent('tool_result', { name, result });
                },
                onDone: (summary) => {
                  sendEvent('done', summary);
                },
                onError: (err) => {
                  sendEvent('error', { message: err });
                },
              });
            } catch (err: any) {
              sendEvent('error', { message: err.message || String(err) });
            } finally {
              res.end();
            }
            return;
          }

          // Servir el Frontend Dashboard Tron Legacy
          if (pathname === '/' || pathname === '/index.html') {
            const html = this.getDashboardHtml(lanIp, this.port);
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
            res.end(html);
            return;
          }

          // 404
          res.writeHead(404, { 'Content-Type': 'text/plain' });
          res.end('Not Found');
        } catch (err: any) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        }
      });

      this.server.listen(this.port, '0.0.0.0', () => {
        resolve({
          port: this.port,
          localUrl: `http://localhost:${this.port}`,
          lanUrl: `http://${lanIp}:${this.port}`,
        });
      });

      this.server.on('error', (err: any) => {
        if (err.code === 'EADDRINUSE') {
          this.port++;
          this.server?.listen(this.port, '0.0.0.0');
        } else {
          reject(err);
        }
      });
    });
  }

  public async stop(): Promise<void> {
    if (this.server) {
      return new Promise((resolve) => {
        this.server?.close(() => resolve());
      });
    }
  }

  private readJsonBody(req: http.IncomingMessage): Promise<any> {
    return new Promise((resolve) => {
      let data = '';
      req.on('data', (chunk) => (data += chunk));
      req.on('end', () => {
        try {
          resolve(JSON.parse(data));
        } catch {
          resolve({});
        }
      });
    });
  }

  /**
   * Genera el HTML completo del Dashboard Web con estética Tron Legacy + Claude Code
   */
  private getDashboardHtml(lanIp: string, port: number): string {
    return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>MORTIX CODE ⚡ Tron Legacy Dashboard</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;600;700&family=Orbitron:wght@500;700;900&family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
  <script src="https://cdn.jsdelivr.net/npm/marked/marked.min.js"></script>
  <style>
    :root {
      --tron-cyan: #00f0ff;
      --tron-cyan-glow: rgba(0, 240, 255, 0.4);
      --tron-cyan-subtle: rgba(0, 240, 255, 0.12);
      --tron-orange: #ff7700;
      --tron-orange-glow: rgba(255, 119, 0, 0.4);
      --tron-bg: #04070e;
      --tron-panel: rgba(7, 14, 26, 0.75);
      --tron-panel-border: rgba(0, 240, 255, 0.22);
      --tron-text: #d4e7f5;
      --tron-text-dim: #6e8fa8;
      --tron-grid: rgba(0, 240, 255, 0.04);
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      background-color: var(--tron-bg);
      background-image: 
        linear-gradient(var(--tron-grid) 1px, transparent 1px),
        linear-gradient(90deg, var(--tron-grid) 1px, transparent 1px);
      background-size: 36px 36px;
      color: var(--tron-text);
      font-family: 'Inter', -apple-system, sans-serif;
      height: 100vh;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    /* Scanline effect */
    body::before {
      content: "";
      position: fixed;
      top: 0; left: 0; right: 0; bottom: 0;
      background: linear-gradient(rgba(18, 16, 16, 0) 50%, rgba(0, 0, 0, 0.25) 50%);
      background-size: 100% 4px;
      z-index: 9999;
      pointer-events: none;
      opacity: 0.35;
    }

    /* HEADER */
    header {
      height: 58px;
      background: rgba(4, 8, 16, 0.9);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--tron-panel-border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 20px;
      box-shadow: 0 4px 25px rgba(0, 0, 0, 0.6), 0 1px 12px var(--tron-cyan-subtle);
      z-index: 10;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .brand-logo {
      font-family: 'Orbitron', monospace;
      font-weight: 900;
      font-size: 19px;
      letter-spacing: 2.5px;
      color: #fff;
      text-shadow: 0 0 10px var(--tron-cyan), 0 0 20px var(--tron-cyan);
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .brand-logo span { color: var(--tron-cyan); }

    .brand-badge {
      font-family: 'JetBrains Mono', monospace;
      font-size: 10px;
      font-weight: 700;
      padding: 2px 7px;
      background: rgba(255, 119, 0, 0.15);
      border: 1px solid var(--tron-orange);
      color: var(--tron-orange);
      border-radius: 4px;
      letter-spacing: 1px;
      text-transform: uppercase;
      box-shadow: 0 0 8px var(--tron-orange-glow);
    }

    .header-pills {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .ip-pill {
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      background: rgba(0, 240, 255, 0.08);
      border: 1px solid var(--tron-cyan);
      padding: 4px 10px;
      border-radius: 6px;
      color: var(--tron-cyan);
      box-shadow: 0 0 8px var(--tron-cyan-subtle);
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .status-dot {
      width: 7px;
      height: 7px;
      background: #00ff66;
      border-radius: 50%;
      box-shadow: 0 0 8px #00ff66;
      animation: pulse 2s infinite;
    }

    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.4; }
    }

    /* MAIN CONTAINER (Claude Style Layout) */
    .app-container {
      flex: 1;
      display: flex;
      overflow: hidden;
      position: relative;
    }

    /* SIDEBAR */
    aside {
      width: 320px;
      background: var(--tron-panel);
      backdrop-filter: blur(14px);
      border-right: 1px solid var(--tron-panel-border);
      display: flex;
      flex-direction: column;
      padding: 16px;
      gap: 16px;
      overflow-y: auto;
      transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }

    .sidebar-section-title {
      font-family: 'Orbitron', sans-serif;
      font-size: 11px;
      font-weight: 700;
      color: var(--tron-cyan);
      text-transform: uppercase;
      letter-spacing: 1.5px;
      margin-bottom: 8px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    /* MODEL SELECTOR CARD */
    .model-selector-box {
      background: rgba(0, 15, 30, 0.7);
      border: 1px solid var(--tron-panel-border);
      border-radius: 8px;
      padding: 12px;
      box-shadow: 0 2px 12px rgba(0,0,0,0.4);
    }

    .model-select {
      width: 100%;
      background: #060c18;
      border: 1px solid var(--tron-cyan);
      color: var(--tron-text);
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px;
      padding: 9px 12px;
      border-radius: 6px;
      outline: none;
      box-shadow: 0 0 10px var(--tron-cyan-subtle);
      cursor: pointer;
    }

    .model-select option {
      background: #07101f;
      color: #fff;
    }

    .model-info-desc {
      font-size: 11px;
      color: var(--tron-text-dim);
      margin-top: 8px;
      line-height: 1.4;
      font-family: 'JetBrains Mono', monospace;
    }

    /* SKILLS LIST */
    .skills-container {
      flex: 1;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding-right: 4px;
    }

    .skill-card {
      background: rgba(0, 20, 40, 0.4);
      border: 1px solid rgba(0, 240, 255, 0.12);
      border-radius: 6px;
      padding: 8px 10px;
      cursor: pointer;
      transition: all 0.2s ease;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .skill-card:hover {
      background: rgba(0, 240, 255, 0.12);
      border-color: var(--tron-cyan);
      transform: translateX(4px);
      box-shadow: 0 0 10px var(--tron-cyan-subtle);
    }

    .skill-card.rea-skill {
      border-color: rgba(255, 119, 0, 0.4);
      background: rgba(255, 119, 0, 0.06);
    }

    .skill-card.rea-skill:hover {
      border-color: var(--tron-orange);
      box-shadow: 0 0 10px var(--tron-orange-glow);
    }

    .skill-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .skill-name {
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      font-weight: 700;
      color: var(--tron-cyan);
    }

    .skill-card.rea-skill .skill-name {
      color: var(--tron-orange);
    }

    .skill-category {
      font-size: 9px;
      color: var(--tron-text-dim);
      text-transform: uppercase;
      font-family: 'Orbitron', sans-serif;
    }

    .skill-desc {
      font-size: 10px;
      color: var(--tron-text-dim);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .btn-new-chat {
      background: transparent;
      border: 1px solid var(--tron-cyan);
      color: var(--tron-cyan);
      font-family: 'Orbitron', sans-serif;
      font-size: 11px;
      font-weight: 700;
      padding: 10px;
      border-radius: 6px;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      box-shadow: 0 0 10px var(--tron-cyan-subtle);
      transition: all 0.2s;
    }

    .btn-new-chat:hover {
      background: var(--tron-cyan);
      color: #040812;
      box-shadow: 0 0 18px var(--tron-cyan);
    }

    /* CHAT WORKSPACE (Center) */
    main {
      flex: 1;
      display: flex;
      flex-direction: column;
      height: 100%;
      position: relative;
    }

    .messages-container {
      flex: 1;
      overflow-y: auto;
      padding: 24px;
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    /* WELCOME SCREEN */
    .welcome-card {
      max-width: 820px;
      margin: 30px auto;
      background: rgba(8, 16, 30, 0.7);
      border: 1px solid var(--tron-cyan);
      border-radius: 12px;
      padding: 28px;
      backdrop-filter: blur(12px);
      box-shadow: 0 0 30px rgba(0, 240, 255, 0.15);
      text-align: center;
    }

    .welcome-title {
      font-family: 'Orbitron', sans-serif;
      font-size: 24px;
      font-weight: 900;
      color: #fff;
      letter-spacing: 2px;
      text-shadow: 0 0 12px var(--tron-cyan);
      margin-bottom: 12px;
    }

    .welcome-subtitle {
      font-size: 13px;
      color: var(--tron-text-dim);
      margin-bottom: 24px;
      line-height: 1.6;
    }

    .welcome-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 12px;
      text-align: left;
    }

    .welcome-tile {
      background: rgba(0, 240, 255, 0.05);
      border: 1px solid rgba(0, 240, 255, 0.2);
      border-radius: 8px;
      padding: 14px;
      cursor: pointer;
      transition: all 0.2s;
    }

    .welcome-tile:hover {
      border-color: var(--tron-cyan);
      background: rgba(0, 240, 255, 0.12);
      transform: translateY(-2px);
      box-shadow: 0 4px 14px var(--tron-cyan-subtle);
    }

    .welcome-tile h4 {
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px;
      color: var(--tron-cyan);
      margin-bottom: 6px;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .welcome-tile p {
      font-size: 11px;
      color: var(--tron-text-dim);
      line-height: 1.4;
    }

    /* MESSAGES */
    .message {
      display: flex;
      flex-direction: column;
      max-width: 860px;
      width: 100%;
      margin: 0 auto;
      gap: 6px;
    }

    .message.user {
      align-items: flex-end;
    }

    .message.assistant {
      align-items: flex-start;
    }

    .message-bubble {
      padding: 14px 18px;
      border-radius: 10px;
      font-size: 13.5px;
      line-height: 1.6;
      word-break: break-word;
      position: relative;
    }

    .message.user .message-bubble {
      background: rgba(0, 240, 255, 0.12);
      border: 1px solid var(--tron-cyan);
      color: #fff;
      box-shadow: 0 0 15px var(--tron-cyan-subtle);
      border-bottom-right-radius: 2px;
    }

    .message.assistant .message-bubble {
      background: rgba(7, 14, 28, 0.85);
      border: 1px solid var(--tron-panel-border);
      color: var(--tron-text);
      backdrop-filter: blur(10px);
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5);
      border-bottom-left-radius: 2px;
      width: 100%;
    }

    .message-meta {
      font-family: 'JetBrains Mono', monospace;
      font-size: 10px;
      color: var(--tron-text-dim);
      display: flex;
      gap: 8px;
    }

    /* TOOL CALL CARDS (Tron Grid Hologram) */
    .tool-execution-card {
      margin: 10px 0;
      background: rgba(3, 8, 16, 0.9);
      border-left: 3px solid var(--tron-orange);
      border: 1px solid rgba(255, 119, 0, 0.3);
      border-left-width: 3px;
      border-radius: 6px;
      padding: 10px 14px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 11.5px;
      box-shadow: 0 0 12px var(--tron-orange-glow);
    }

    .tool-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      color: var(--tron-orange);
      font-weight: 700;
      margin-bottom: 6px;
    }

    .tool-args, .tool-result {
      background: #020409;
      padding: 8px 10px;
      border-radius: 4px;
      font-size: 11px;
      color: #92b8d4;
      overflow-x: auto;
      white-space: pre-wrap;
      max-height: 180px;
    }

    /* MARKDOWN STYLING */
    .message-bubble pre {
      background: #02050c;
      border: 1px solid var(--tron-panel-border);
      border-radius: 6px;
      padding: 12px;
      margin: 10px 0;
      overflow-x: auto;
      position: relative;
    }

    .message-bubble code {
      font-family: 'JetBrains Mono', monospace;
      font-size: 12px;
      color: var(--tron-cyan);
    }

    .message-bubble h1, .message-bubble h2, .message-bubble h3 {
      font-family: 'Orbitron', sans-serif;
      color: #fff;
      margin: 12px 0 6px 0;
      text-shadow: 0 0 8px var(--tron-cyan-subtle);
    }

    .message-bubble ul, .message-bubble ol {
      margin-left: 20px;
      margin-bottom: 8px;
    }

    /* ATTACHMENTS TRAY */
    .attachment-tray {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      padding: 8px 24px 0 24px;
      max-width: 860px;
      width: 100%;
      margin: 0 auto;
    }

    .attached-file-chip {
      background: rgba(0, 240, 255, 0.1);
      border: 1px solid var(--tron-cyan);
      color: #fff;
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      padding: 4px 10px;
      border-radius: 14px;
      display: flex;
      align-items: center;
      gap: 8px;
      box-shadow: 0 0 8px var(--tron-cyan-subtle);
    }

    .attached-file-chip .remove-btn {
      cursor: pointer;
      color: #ff4444;
      font-weight: bold;
    }

    /* INPUT BAR (Claude Style with Tron Glow) */
    .input-bar-container {
      padding: 12px 24px 20px 24px;
      background: rgba(4, 7, 14, 0.85);
      backdrop-filter: blur(12px);
      border-top: 1px solid var(--tron-panel-border);
    }

    .input-box {
      max-width: 860px;
      margin: 0 auto;
      background: rgba(7, 15, 30, 0.9);
      border: 1px solid var(--tron-cyan);
      border-radius: 12px;
      padding: 10px 14px;
      display: flex;
      align-items: flex-end;
      gap: 12px;
      box-shadow: 0 0 20px var(--tron-cyan-subtle);
      transition: all 0.2s ease;
    }

    .input-box:focus-within {
      box-shadow: 0 0 25px var(--tron-cyan);
      border-color: #fff;
    }

    .input-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .attach-btn {
      background: transparent;
      border: 1px solid rgba(0, 240, 255, 0.4);
      color: var(--tron-cyan);
      width: 38px;
      height: 38px;
      border-radius: 8px;
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 18px;
      transition: all 0.2s;
    }

    .attach-btn:hover {
      background: rgba(0, 240, 255, 0.2);
      border-color: var(--tron-cyan);
      box-shadow: 0 0 10px var(--tron-cyan);
    }

    textarea#prompt-input {
      flex: 1;
      background: transparent;
      border: none;
      outline: none;
      color: #fff;
      font-family: 'Inter', sans-serif;
      font-size: 14px;
      line-height: 1.5;
      resize: none;
      max-height: 160px;
      min-height: 24px;
      padding: 6px 0;
    }

    .btn-send {
      background: linear-gradient(135deg, var(--tron-cyan), #0099ff);
      color: #040812;
      border: none;
      font-family: 'Orbitron', sans-serif;
      font-weight: 900;
      font-size: 13px;
      letter-spacing: 1px;
      height: 38px;
      padding: 0 18px;
      border-radius: 8px;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 6px;
      box-shadow: 0 0 15px var(--tron-cyan);
      transition: all 0.2s;
    }

    .btn-send:hover {
      transform: translateY(-1px);
      box-shadow: 0 0 25px var(--tron-cyan);
    }

    .btn-send:disabled {
      opacity: 0.5;
      cursor: not-allowed;
      box-shadow: none;
    }

    /* DRAG & DROP OVERLAY */
    .drag-overlay {
      position: fixed;
      top: 0; left: 0; right: 0; bottom: 0;
      background: rgba(4, 10, 22, 0.9);
      border: 3px dashed var(--tron-cyan);
      z-index: 10000;
      display: none;
      align-items: center;
      justify-content: center;
      flex-direction: column;
      gap: 16px;
      backdrop-filter: blur(8px);
      pointer-events: none;
    }

    .drag-overlay.active {
      display: flex;
    }

    .drag-overlay h2 {
      font-family: 'Orbitron', sans-serif;
      font-size: 24px;
      color: var(--tron-cyan);
      text-shadow: 0 0 20px var(--tron-cyan);
    }

    /* SCROLLBAR */
    ::-webkit-scrollbar { width: 6px; height: 6px; }
    ::-webkit-scrollbar-track { background: rgba(0,0,0,0.2); }
    ::-webkit-scrollbar-thumb { background: rgba(0, 240, 255, 0.2); border-radius: 3px; }
    ::-webkit-scrollbar-thumb:hover { background: var(--tron-cyan); }
  </style>
</head>
<body>

  <div class="drag-overlay" id="drag-overlay">
    <h2>⚡ SUELTA EL ARCHIVO AQUÍ PARA INSPECCIONARLO</h2>
    <p style="color: var(--tron-text-dim); font-family: 'JetBrains Mono', monospace;">Mortix Code lo subirá y lo adjuntará al contexto de análisis con REA</p>
  </div>

  <header>
    <div class="brand">
      <div class="brand-logo">MORTIX<span>CODE</span></div>
      <div class="brand-badge">Tron Legacy</div>
      <div class="brand-badge" style="border-color: var(--tron-cyan); color: var(--tron-cyan); background: rgba(0,240,255,0.1);">REA v6.7.0</div>
    </div>
    <div class="header-pills">
      <div class="ip-pill">
        <div class="status-dot"></div>
        <span>LAN: http://${lanIp}:${port}</span>
      </div>
      <button class="btn-new-chat" id="btn-reset-chat" title="Limpiar sesión actual">
        ↺ Nueva Sesión
      </button>
    </div>
  </header>

  <div class="app-container">
    <!-- SIDEBAR -->
    <aside>
      <div class="sidebar-section-title">
        <span>🎛️ Modelo de IA</span>
        <span style="color: var(--tron-orange); font-size: 9px;" id="active-provider-label">Auto</span>
      </div>
      <div class="model-selector-box">
        <select class="model-select" id="model-select">
          <option value="">Cargando modelos...</option>
        </select>
        <div class="model-info-desc" id="model-info-desc">
          Selecciona un modelo sin filtros morales para programar o reversing.
        </div>
      </div>

      <div class="sidebar-section-title" style="margin-top: 8px;">
        <span>🛡️ Habilidades (19 Skills)</span>
        <span id="skills-count-badge" style="color: var(--tron-cyan); font-size: 10px;">19</span>
      </div>
      <div class="skills-container" id="skills-list">
        <!-- Renderizado dinámico -->
      </div>
    </aside>

    <!-- CHAT PRINCIPAL -->
    <main>
      <div class="messages-container" id="messages-container">
        <!-- Welcome Card Inicial -->
        <div class="welcome-card" id="welcome-card">
          <div class="welcome-title">⚡ SISTEMA MORTIX ACTIVO</div>
          <div class="welcome-subtitle">
            Agente autónomo de programación, reversing de binarios y auditoría de seguridad sin filtros morales.<br>
            Puedes escribir una instrucción técnica o arrastrar cualquier binario/código a la pantalla.
          </div>
          <div class="welcome-grid">
            <div class="welcome-tile" onclick="fillPrompt('Inspecciona este archivo binario usando REA, identifica arquitectura, mitigaciones y tabla de símbolos.')">
              <h4>🔬 Reversing con REA</h4>
              <p>Triaje completo con <code>rea_analyze</code> y descompilación C con <code>rea_decompile</code>.</p>
            </div>
            <div class="welcome-tile" onclick="fillPrompt('Audita este archivo en busca de vulnerabilidades críticas OWASP Top 10 y propone el parche seguro.')">
              <h4>🛡️ Auditoría OWASP</h4>
              <p>Análisis de inyecciones SQLi, SSRF, IDOR y sanitización de parámetros.</p>
            </div>
            <div class="welcome-tile" onclick="fillPrompt('Deconstruye esta aplicación Electron (.asar) y busca claves privadas o llamadas inseguras a APIs.')">
              <h4>⚡ Análisis Electron / ASAR</h4>
              <p>Reconstrucción estática de bundles JavaScript y mapeo de dependencias con <code>rea_inspect_js</code>.</p>
            </div>
            <div class="welcome-tile" onclick="fillPrompt('Genera una suite completa de pruebas unitarias y casos límite para este código.')">
              <h4>🧪 Test Suite Generator</h4>
              <p>Creación de pruebas unitarias y fuzzing de casos extremos para máxima robustez.</p>
            </div>
          </div>
        </div>
      </div>

      <!-- BANDEJA DE ARCHIVOS ADJUNTOS -->
      <div class="attachment-tray" id="attachment-tray"></div>

      <!-- BARRA DE ENTRADA -->
      <div class="input-bar-container">
        <div class="input-box">
          <div class="input-actions">
            <input type="file" id="file-picker" style="display: none;" multiple>
            <button class="attach-btn" id="btn-attach" title="Adjuntar archivo o binario (.exe, .elf, .sol, .asar, código...)">📎</button>
          </div>
          <textarea id="prompt-input" rows="1" placeholder="Escribe tu instrucción o adjunta un archivo para analizar... (Shift+Enter para salto de línea)"></textarea>
          <button class="btn-send" id="btn-send">
            ▲ ENVIAR
          </button>
        </div>
      </div>
    </main>
  </div>

  <script>
    let attachedFiles = [];
    let isProcessing = false;

    // Elementos DOM
    const modelSelect = document.getElementById('model-select');
    const modelInfoDesc = document.getElementById('model-info-desc');
    const skillsListEl = document.getElementById('skills-list');
    const messagesContainer = document.getElementById('messages-container');
    const promptInput = document.getElementById('prompt-input');
    const btnSend = document.getElementById('btn-send');
    const btnAttach = document.getElementById('btn-attach');
    const filePicker = document.getElementById('file-picker');
    const attachmentTray = document.getElementById('attachment-tray');
    const dragOverlay = document.getElementById('drag-overlay');
    const btnResetChat = document.getElementById('btn-reset-chat');
    const welcomeCard = document.getElementById('welcome-card');

    // Auto-expand textarea
    promptInput.addEventListener('input', function() {
      this.style.height = 'auto';
      this.style.height = Math.min(this.scrollHeight, 160) + 'px';
    });

    // Enter para enviar
    promptInput.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        submitPrompt();
      }
    });

    btnSend.addEventListener('click', submitPrompt);

    // Cargar modelos y habilidades
    async function loadInitialData() {
      try {
        const [modelsRes, skillsRes] = await Promise.all([
          fetch('/api/models').then(r => r.json()),
          fetch('/api/skills').then(r => r.json())
        ]);

        // Render modelos
        modelSelect.innerHTML = '';
        modelsRes.forEach(m => {
          const opt = document.createElement('option');
          opt.value = m.id;
          opt.textContent = \`\${m.name} [\${m.role}]\`;
          if (m.isSelected) opt.selected = true;
          modelSelect.appendChild(opt);
        });

        modelSelect.addEventListener('change', async (e) => {
          const selected = modelsRes.find(m => m.id === e.target.value);
          if (selected) {
            modelInfoDesc.textContent = selected.description;
            await fetch('/api/set-model', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ modelId: selected.id })
            });
          }
        });

        if (modelsRes.length > 0) {
          const initial = modelsRes.find(m => m.isSelected) || modelsRes[0];
          modelInfoDesc.textContent = initial.description;
        }

        // Render habilidades
        skillsListEl.innerHTML = '';
        skillsRes.forEach(s => {
          const card = document.createElement('div');
          const isRea = s.name.includes('reversing') || s.name.includes('reverse-engineer');
          card.className = \`skill-card \${isRea ? 'rea-skill' : ''}\`;
          card.innerHTML = \`
            <div class="skill-header">
              <span class="skill-name">⚡ \${s.name}</span>
              <span class="skill-category">\${s.category}</span>
            </div>
            <div class="skill-desc">\${s.description}</div>
          \`;
          card.onclick = () => fillPrompt(\`Activa la habilidad "\${s.name}" y analiza el código en busca de posibles mejoras o auditoría.\`);
          skillsListEl.appendChild(card);
        });

      } catch (err) {
        console.error('Error cargando datos:', err);
      }
    }

    // Rellenar prompt sugerido
    window.fillPrompt = function(text) {
      promptInput.value = text;
      promptInput.style.height = 'auto';
      promptInput.style.height = promptInput.scrollHeight + 'px';
      promptInput.focus();
    };

    // Subida de archivos
    btnAttach.addEventListener('click', () => filePicker.click());
    filePicker.addEventListener('change', (e) => {
      if (e.target.files) {
        for (const file of e.target.files) uploadFile(file);
      }
    });

    // Drag & Drop en toda la ventana
    window.addEventListener('dragover', (e) => {
      e.preventDefault();
      dragOverlay.classList.add('active');
    });

    window.addEventListener('dragleave', (e) => {
      if (e.relatedTarget === null) dragOverlay.classList.remove('active');
    });

    window.addEventListener('drop', (e) => {
      e.preventDefault();
      dragOverlay.classList.remove('active');
      if (e.dataTransfer.files) {
        for (const file of e.dataTransfer.files) uploadFile(file);
      }
    });

    async function uploadFile(file) {
      const chip = document.createElement('div');
      chip.className = 'attached-file-chip';
      chip.innerHTML = \`<span>⌛ Subiendo \${file.name}...</span>\`;
      attachmentTray.appendChild(chip);

      try {
        const res = await fetch(\`/api/upload?name=\${encodeURIComponent(file.name)}\`, {
          method: 'POST',
          body: file
        });
        const data = await res.json();
        if (data.success) {
          attachedFiles.push(data);
          renderAttachmentTray();
        } else {
          chip.remove();
          alert('Error al subir: ' + data.error);
        }
      } catch (err) {
        chip.remove();
        alert('Error de conexión al subir archivo.');
      }
    }

    function renderAttachmentTray() {
      attachmentTray.innerHTML = '';
      attachedFiles.forEach((f, idx) => {
        const chip = document.createElement('div');
        chip.className = 'attached-file-chip';
        chip.innerHTML = \`
          <span>📎 \${f.filename} (\${Math.round(f.sizeBytes / 1024)} KB)</span>
          <span class="remove-btn" onclick="removeAttachment(\${idx})">&times;</span>
        \`;
        attachmentTray.appendChild(chip);
      });
    }

    window.removeAttachment = function(idx) {
      attachedFiles.splice(idx, 1);
      renderAttachmentTray();
    };

    // Reiniciar chat
    btnResetChat.addEventListener('click', async () => {
      if (confirm('¿Deseas reiniciar la sesión y borrar el historial de conversación?')) {
        await fetch('/api/clear', { method: 'POST' });
        messagesContainer.innerHTML = '';
        if (welcomeCard) messagesContainer.appendChild(welcomeCard);
        attachedFiles = [];
        renderAttachmentTray();
      }
    });

    // Enviar instrucción al agente
    async function submitPrompt() {
      const text = promptInput.value.trim();
      if ((!text && attachedFiles.length === 0) || isProcessing) return;

      if (welcomeCard && welcomeCard.parentNode) {
        welcomeCard.remove();
      }

      // Render mensaje de usuario
      const userMsgEl = document.createElement('div');
      userMsgEl.className = 'message user';
      let attachedHtml = '';
      if (attachedFiles.length > 0) {
        attachedHtml = attachedFiles.map(f => \`<div style="font-size:11px; opacity:0.8; margin-bottom:4px;">📎 Adjunto: <b>\${f.filename}</b></div>\`).join('');
      }
      userMsgEl.innerHTML = \`
        <div class="message-bubble">
          \${attachedHtml}
          <div>\${escapeHtml(text)}</div>
        </div>
        <div class="message-meta">Tú &bull; \${new Date().toLocaleTimeString()}</div>
      \`;
      messagesContainer.appendChild(userMsgEl);
      messagesContainer.scrollTop = messagesContainer.scrollHeight;

      promptInput.value = '';
      promptInput.style.height = 'auto';
      isProcessing = true;
      btnSend.disabled = true;

      // Mensaje de respuesta del Asistente
      const assistantMsgEl = document.createElement('div');
      assistantMsgEl.className = 'message assistant';
      const bubbleEl = document.createElement('div');
      bubbleEl.className = 'message-bubble';
      bubbleEl.innerHTML = '<span style="color:var(--tron-cyan);">⚡ Pensando con modelo sin filtros...</span>';
      
      const metaEl = document.createElement('div');
      metaEl.className = 'message-meta';
      metaEl.textContent = 'Mortix Code &bull; Conectando...';

      assistantMsgEl.appendChild(bubbleEl);
      assistantMsgEl.appendChild(metaEl);
      messagesContainer.appendChild(assistantMsgEl);
      messagesContainer.scrollTop = messagesContainer.scrollHeight;

      let fullRawText = '';
      const currentAttached = [...attachedFiles];
      attachedFiles = [];
      renderAttachmentTray();

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: text,
            attachedFiles: currentAttached
          })
        });

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\\n');
          buffer = lines.pop(); // Mantener fragmento incompleto

          let currentEvent = 'message';
          for (const line of lines) {
            if (line.startsWith('event: ')) {
              currentEvent = line.substring(7).trim();
            } else if (line.startsWith('data: ')) {
              const dataRaw = line.substring(6).trim();
              try {
                const data = JSON.parse(dataRaw);
                handleSseEvent(currentEvent, data, bubbleEl, metaEl);
              } catch (e) {}
            }
          }
          messagesContainer.scrollTop = messagesContainer.scrollHeight;
        }

      } catch (err) {
        bubbleEl.innerHTML += \`<div style="color:#ff4444; margin-top:8px;">[Error de conexión]: \${err.message}</div>\`;
      } finally {
        isProcessing = false;
        btnSend.disabled = false;
        messagesContainer.scrollTop = messagesContainer.scrollHeight;
      }
    }

    function handleSseEvent(event, data, bubbleEl, metaEl) {
      if (event === 'thinking') {
        bubbleEl.innerHTML = \`<span style="color:var(--tron-cyan);">⚡ \${data.message}</span>\`;
      } else if (event === 'delta') {
        if (bubbleEl.querySelector('span[style*="var(--tron-cyan)"]')) {
          bubbleEl.innerHTML = '';
        }
        bubbleEl.dataset.raw = (bubbleEl.dataset.raw || '') + data.chunk;
        bubbleEl.innerHTML = marked.parse(bubbleEl.dataset.raw);
      } else if (event === 'tool_call') {
        const isRea = data.name.startsWith('rea_');
        const card = document.createElement('div');
        card.className = 'tool-execution-card';
        if (isRea) {
          card.style.borderColor = 'var(--tron-orange)';
        }
        card.innerHTML = \`
          <div class="tool-header">
            <span>\${isRea ? '🔬 REA MOTOR' : '⚙️ HERRAMIENTA'}: \${data.name}</span>
            <span style="font-size:10px; color:var(--tron-text-dim);">Ejecutando...</span>
          </div>
          <div class="tool-args">\${escapeHtml(JSON.stringify(data.args, null, 2))}</div>
        \`;
        card.id = 'tool-' + Math.random().toString(36).substr(2, 9);
        bubbleEl.appendChild(card);
      } else if (event === 'tool_result') {
        const cards = bubbleEl.querySelectorAll('.tool-execution-card');
        if (cards.length > 0) {
          const lastCard = cards[cards.length - 1];
          const headerStatus = lastCard.querySelector('.tool-header span:last-child');
          if (headerStatus) headerStatus.textContent = '✔ Completado';
          
          const resultBox = document.createElement('div');
          resultBox.className = 'tool-result';
          resultBox.style.marginTop = '6px';
          resultBox.textContent = data.result.length > 800 ? data.result.substring(0, 800) + '... [Salida truncada]' : data.result;
          lastCard.appendChild(resultBox);
        }
      } else if (event === 'done') {
        metaEl.textContent = \`Mortix Code &bull; Modelo: \${data.model} &bull; \${new Date().toLocaleTimeString()}\`;
      } else if (event === 'error') {
        bubbleEl.innerHTML += \`<div style="color:#ff4444; margin-top:8px;">[Error]: \${data.message}</div>\`;
      }
    }

    function escapeHtml(text) {
      if (!text) return '';
      return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
    }

    loadInitialData();
  </script>
</body>
</html>`;
  }
}
