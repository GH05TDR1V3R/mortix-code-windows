import OpenAI from 'openai';
import { config } from '../config.js';
import { FREE_MODELS, ModelDefinition } from './models.js';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  name?: string;
  tool_call_id?: string;
  tool_calls?: any[];
}

export interface CompletionOptions {
  messages: ChatMessage[];
  tools?: any[];
  preferredRole?: 'planner' | 'coder' | 'fast';
  onStreamChunk?: (chunk: string) => void;
}

export class ProviderRouter {
  private clients: Map<string, OpenAI> = new Map();
  private selectedModelId: string | null = null;

  constructor() {
    this.initClients();
  }

  public setSelectedModel(modelId: string | null) {
    this.selectedModelId = modelId;
  }

  public getSelectedModel(): string {
    return this.selectedModelId || config.defaultCoderModel;
  }

  public getActiveProviders(): string[] {
    return Array.from(this.clients.keys());
  }

  private initClients() {
    // Ollama local (siempre disponible, no necesita API key)
    this.clients.set(
      'ollama-local',
      new OpenAI({
        apiKey: 'ollama',
        baseURL: config.ollamaLocalUrl,
      })
    );

    if (config.openrouterApiKey) {
      this.clients.set(
        'openrouter',
        new OpenAI({
          apiKey: config.openrouterApiKey,
          baseURL: 'https://openrouter.ai/api/v1',
          defaultHeaders: {
            'HTTP-Referer': 'https://github.com/mortix/mortix-code',
            'X-Title': 'Mortix Code AI Agent',
          },
        })
      );
    }

    if (config.ollamaApiKey) {
      this.clients.set(
        'ollama',
        new OpenAI({
          apiKey: config.ollamaApiKey,
          baseURL: 'https://ollama.com/v1',
        })
      );
    }

    if (config.groqApiKey) {
      this.clients.set(
        'groq',
        new OpenAI({
          apiKey: config.groqApiKey,
          baseURL: 'https://api.groq.com/openai/v1',
        })
      );
    }

    if (config.sambanovaApiKey) {
      this.clients.set(
        'sambanova',
        new OpenAI({
          apiKey: config.sambanovaApiKey,
          baseURL: 'https://api.sambanova.ai/v1',
        })
      );
    }
  }

  /**
   * Obtiene la lista de candidatos según el rol solicitado y las claves disponibles
   */
  private getCandidateModels(preferredRole: 'planner' | 'coder' | 'fast' = 'coder'): { model: ModelDefinition; client: OpenAI }[] {
    const candidates: { model: ModelDefinition; client: OpenAI }[] = [];

    // 1. Si el usuario ha seleccionado un modelo explícito desde el Dashboard Web o CLI
    if (this.selectedModelId) {
      const explicitModel = FREE_MODELS.find((m) => m.id === this.selectedModelId);
      if (explicitModel && this.clients.has(explicitModel.provider)) {
        candidates.push({ model: explicitModel, client: this.clients.get(explicitModel.provider)! });
      }
    }

    // 2. Priorizar modelos según el rol y la configuración por defecto
    const preferredModelId =
      preferredRole === 'planner' ? config.defaultPlannerModel : config.defaultCoderModel;

    // Buscar si el modelo por defecto exacto existe y tiene cliente
    const exactDefault = FREE_MODELS.find((m) => m.id === preferredModelId);
    if (exactDefault && this.clients.has(exactDefault.provider) && !candidates.some(c => c.model.id === exactDefault.id)) {
      candidates.push({ model: exactDefault, client: this.clients.get(exactDefault.provider)! });
    }

    const filtered = FREE_MODELS.filter((m) => {
      if (exactDefault && m.id === exactDefault.id) return false; // ya añadido
      const client = this.clients.get(m.provider);
      return client !== undefined && (m.role === preferredRole || m.role === 'coder');
    });

    for (const model of filtered) {
      const client = this.clients.get(model.provider)!;
      candidates.push({ model, client });
    }

    // Si no hay candidatos específicos del rol, añadir cualquier modelo con cliente activo
    if (candidates.length === 0) {
      for (const model of FREE_MODELS) {
        const client = this.clients.get(model.provider);
        if (client) {
          candidates.push({ model, client });
        }
      }
    }

    return candidates;
  }

  /**
   * Ejecuta la llamada LLM con Failover / Conmutación por fallo automática
   */
  async chatCompletion(options: CompletionOptions): Promise<{
    message: ChatMessage;
    usedModel: string;
    usedProvider: string;
  }> {
    const candidates = this.getCandidateModels(options.preferredRole);

    if (candidates.length === 0) {
      throw new Error(
        'No hay ningún proveedor de IA configurado con API Key. Configura al menos una en tu archivo .env (OPENROUTER_API_KEY, GROQ_API_KEY o SAMBANOVA_API_KEY).'
      );
    }

    let lastError: any = null;

    for (const { model, client } of candidates) {
      try {
        const reqPayload: any = {
          model: model.id,
          messages: options.messages,
          temperature: config.temperature,
          max_tokens: 4096,
        };

        if (options.tools && options.tools.length > 0 && model.supportsTools) {
          reqPayload.tools = options.tools;
          reqPayload.tool_choice = 'auto';
        }

        // Si se solicitó streaming
        if (options.onStreamChunk) {
          reqPayload.stream = true;
          const stream = await client.chat.completions.create(reqPayload);
          let fullContent = '';
          const toolCalls: any[] = [];

          for await (const chunk of stream as any) {
            const delta = chunk.choices?.[0]?.delta;
            if (delta?.content) {
              fullContent += delta.content;
              options.onStreamChunk(delta.content);
            }
            if (delta?.tool_calls) {
              for (const tc of delta.tool_calls) {
                if (!toolCalls[tc.index]) {
                  toolCalls[tc.index] = { id: tc.id, type: 'function', function: { name: '', arguments: '' } };
                }
                if (tc.id) toolCalls[tc.index].id = tc.id;
                if (tc.function?.name) toolCalls[tc.index].function.name += tc.function.name;
                if (tc.function?.arguments) toolCalls[tc.index].function.arguments += tc.function.arguments;
              }
            }
          }

          return {
            message: {
              role: 'assistant',
              content: fullContent,
              tool_calls: toolCalls.length > 0 ? toolCalls : undefined,
            },
            usedModel: model.id,
            usedProvider: model.provider,
          };
        } else {
          const response = await client.chat.completions.create(reqPayload);
          const choice = response.choices[0];
          return {
            message: {
              role: 'assistant',
              content: choice.message.content || '',
              tool_calls: choice.message.tool_calls,
            },
            usedModel: model.id,
            usedProvider: model.provider,
          };
        }
      } catch (err: any) {
        // Si el modelo local no soporta herramientas, reintentar sin ellas
        if (options.tools && model.supportsTools && /does not support tools/i.test(err?.message || '')) {
          model.supportsTools = false;
          console.warn(`[Ollama] ${model.id} no soporta tools nativas. Reintentando sin herramientas...`);
          try {
            return await this.chatCompletion({ ...options });
          } catch (e2: any) { lastError = e2; continue; }
        }
        lastError = err;
        // Si hay error de Rate Limit (429) o servicio no disponible, probar inmediatamente el siguiente candidato
        console.warn(`[Failover] Proveedor ${model.provider} (${model.id}) falló: ${err.message}. Conmutando a siguiente modelo...`);
        continue;
      }
    }

    throw new Error(`Todos los modelos/proveedores fallaron. Último error: ${lastError?.message || lastError}`);
  }
}
