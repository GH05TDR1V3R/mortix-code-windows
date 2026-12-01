import { ProviderRouter, ChatMessage } from '../llm/provider-router.js';
import { MORTIX_TOOLS, executeTool } from '../tools/index.js';
import { MORTIX_SYSTEM_PROMPT } from './prompt.js';
import { autoInternetContext } from '../tools/web-tools.js';
import { TerminalUI } from '../ui/terminal.js';
import { SkillManager } from '../skills/skill-manager.js';
import chalk from 'chalk';

export interface AgentCallbacks {
  onSkillMatch?: (skills: string[]) => void;
  onIteration?: (iteration: number) => void;
  onThinking?: (text: string) => void;
  onStreamChunk?: (chunk: string) => void;
  onToolCall?: (name: string, args: any) => void;
  onToolResult?: (name: string, result: string) => void;
  onDone?: (summary: { content: string; model: string }) => void;
  onError?: (error: string) => void;
}

export class AgentLoop {
  private router: ProviderRouter;
  private ui: TerminalUI;
  private skillManager: SkillManager;
  private history: ChatMessage[] = [];
  private maxIterations = 25;

  constructor(router: ProviderRouter, ui: TerminalUI, skillManager?: SkillManager) {
    this.router = router;
    this.ui = ui;
    this.skillManager = skillManager || new SkillManager();
    this.reset();
  }

  reset() {
    this.history = [
      {
        role: 'system',
        content: MORTIX_SYSTEM_PROMPT,
      },
    ];
  }

  getHistory(): ChatMessage[] {
    return this.history;
  }

  async runTask(userGoal: string, callbacks?: AgentCallbacks): Promise<{ content: string; model: string }> {
    // Detectar si alguna habilidad especializada coincide con el objetivo del usuario
    const matchedSkills = this.skillManager.matchSkills(userGoal);
    if (matchedSkills.length > 0) {
      const skillNames = matchedSkills.map((s) => s.name);
      console.log(`\n${chalk.bgMagenta.black(' SKILL ACTIVADA ')} ${skillNames.map((s) => chalk.bold.magenta(s)).join(', ')}`);
      callbacks?.onSkillMatch?.(skillNames);
      const skillInstructions = this.skillManager.formatSkillPrompt(matchedSkills);
      
      // Inyectar metodología de la skill en el contexto de esta tarea
      this.history.push({
        role: 'system',
        content: skillInstructions,
      });
    }

    // Auto-búsqueda en internet para preguntas de actualidad (tiempo, deportes, noticias...)
    if (process.env.MORTIX_AUTO_INTERNET !== '0') {
      try {
        this.ui.startSpinner('Consultando internet...');
        const webCtx = await autoInternetContext(userGoal);
        this.ui.stopSpinner(true);
        if (webCtx) {
          console.log(`\n${chalk.bgCyan.black(' INTERNET ')} ${chalk.cyan('Datos actualizados obtenidos para tu pregunta')}`);
          callbacks?.onToolCall?.('internet_auto', { query: userGoal });
          callbacks?.onToolResult?.('internet_auto', webCtx);
          this.history.push({ role: 'system', content: webCtx });
        }
      } catch {
        this.ui.stopSpinner(false, 'Sin conexión a internet');
      }
    }

    this.history.push({
      role: 'user',
      content: userGoal,
    });

    let iteration = 0;
    let accumulatedAssistantText = '';
    let usedModelName = '';

    while (iteration < this.maxIterations) {
      iteration++;
      callbacks?.onIteration?.(iteration);

      const thinkingMsg = `Pensando con modelo sin filtros (Iteración ${iteration})...`;
      this.ui.startSpinner(thinkingMsg);
      callbacks?.onThinking?.(thinkingMsg);

      let currentResponseContent = '';

      try {
        const response = await this.router.chatCompletion({
          messages: this.history,
          tools: MORTIX_TOOLS,
          preferredRole: 'coder',
          onStreamChunk: (chunk) => {
            if (!currentResponseContent) {
              this.ui.stopSpinner(true);
            }
            currentResponseContent += chunk;
            accumulatedAssistantText += chunk;
            this.ui.logAssistantStream(chunk);
            callbacks?.onStreamChunk?.(chunk);
          },
        });

        usedModelName = `${response.usedModel} [${response.usedProvider}]`;

        if (!currentResponseContent && response.message.content) {
          this.ui.stopSpinner(true);
          this.ui.logAssistantStream(response.message.content);
          accumulatedAssistantText += response.message.content;
          callbacks?.onStreamChunk?.(response.message.content);
        } else {
          this.ui.stopSpinner(true);
        }
        this.ui.logAssistantEnd();

        // Agregar la respuesta del asistente al historial
        this.history.push(response.message);

        // Si el modelo solicitó llamadas a herramientas
        const toolCalls = response.message.tool_calls;
        if (!toolCalls || toolCalls.length === 0) {
          break;
        }

        // Ejecutar cada herramienta solicitada
        for (const tc of toolCalls) {
          const fnName = tc.function.name;
          let fnArgs: any = {};
          try {
            fnArgs = JSON.parse(tc.function.arguments || '{}');
          } catch {
            fnArgs = tc.function.arguments;
          }

          this.ui.logToolCall(fnName, fnArgs);
          callbacks?.onToolCall?.(fnName, fnArgs);
          this.ui.startSpinner(`Ejecutando ${fnName}...`);

          const result = await executeTool(fnName, fnArgs);
          this.ui.stopSpinner(true);
          this.ui.logToolResult(result);
          callbacks?.onToolResult?.(fnName, result);

          this.history.push({
            role: 'tool',
            tool_call_id: tc.id,
            name: fnName,
            content: result,
          });
        }
      } catch (err: any) {
        this.ui.stopSpinner(false, 'Fallo en la inferencia');
        this.ui.logError(err.message || String(err));
        callbacks?.onError?.(err.message || String(err));
        break;
      }
    }

    if (iteration >= this.maxIterations) {
      this.ui.logInfo(`Se alcanzó el límite de ${this.maxIterations} iteraciones.`);
    }

    const resultSummary = { content: accumulatedAssistantText, model: usedModelName };
    callbacks?.onDone?.(resultSummary);
    return resultSummary;
  }
}
