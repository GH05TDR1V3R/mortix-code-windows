export interface ModelDefinition {
  id: string;
  name: string;
  provider: 'openrouter' | 'ollama' | 'ollama-local' | 'mistral' | 'groq' | 'sambanova' | 'huggingface';
  role: 'planner' | 'coder' | 'fast';
  contextWindow: number;
  supportsTools: boolean;
  isUncensored: boolean;
  isFree: boolean;
  description: string;
}

export const FREE_MODELS: ModelDefinition[] = [
  // ============================================================
  // --- MODELO LOCAL POR DEFECTO (OLLAMA EN ESTE PC) ---
  // ============================================================
  {
    id: 'hf.co/bartowski/Dolphin3.0-Llama3.2-3B-GGUF:Q4_K_M',
    name: 'Dolphin 3.0 Llama 3.2 3B (Ollama Local)',
    provider: 'ollama-local',
    role: 'coder',
    contextWindow: 32768,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Dolphin 3.0 3B ejecutándose en local con Ollama. Sin nube, sin API key.'
  },
  {
    id: 'dolphin-phi:2.7b',
    name: 'Dolphin Phi 2.7B (Ollama Local)',
    provider: 'ollama-local',
    role: 'fast',
    contextWindow: 2048,
    supportsTools: false, // Phi-2 no soporta tools nativas en Ollama
    isUncensored: true,
    isFree: true,
    description: 'Dolphin sobre Phi-2 (2.7B) en local. Muy ligero y rápido, sin censura. Contexto corto (2K): ideal para preguntas rápidas, no para tareas largas de código.'
  },
  // ============================================================
  // --- TODOS LOS MODELOS GRATUITOS ACTIVOS EN OLLAMA CLOUD ---
  // ============================================================
  {
    id: 'gemma4:31b',
    name: 'Gemma 4 31B (Ollama Cloud)',
    provider: 'ollama',
    role: 'coder',
    contextWindow: 65536,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Generación de código y soporte nativo de llamadas a herramientas (Google).'
  },
  {
    id: 'beam',
    name: 'Beam Reasoning 1M Context (Ollama Cloud)',
    provider: 'ollama',
    role: 'planner',
    contextWindow: 1048576,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Razonamiento profundo con ventana colosal de 1 MILLÓN de tokens.'
  },
  {
    id: 'gpt-oss:120b',
    name: 'GPT-OSS 120B (Ollama Cloud)',
    provider: 'ollama',
    role: 'coder',
    contextWindow: 65536,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Modelo masivo de 120B parámetros de código abierto para lógica y código general.'
  },
  {
    id: 'nemotron-3-ultra',
    name: 'NVIDIA Nemotron 3 Ultra (Ollama Cloud)',
    provider: 'ollama',
    role: 'planner',
    contextWindow: 131072,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Modelo insignia de NVIDIA para planificación y arquitectura con 128k de contexto.'
  },
  {
    id: 'nemotron-3-super',
    name: 'NVIDIA Nemotron 3 Super (Ollama Cloud)',
    provider: 'ollama',
    role: 'planner',
    contextWindow: 131072,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Super modelo de razonamiento y análisis técnico de NVIDIA.'
  },
  {
    id: 'minimax-m3.1-flash',
    name: 'MiniMax M3.1 Flash (Ollama Cloud)',
    provider: 'ollama',
    role: 'fast',
    contextWindow: 65536,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Inferencia flash ultrarrápida para consultas inmediatas.'
  },
  {
    id: 'nemotron-3-nano:30b',
    name: 'NVIDIA Nemotron 3 Nano 30B (Ollama Cloud)',
    provider: 'ollama',
    role: 'fast',
    contextWindow: 32768,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Modelo compacto y ágil para resúmenes de código e inspección.'
  },
  {
    id: 'gpt-oss:20b',
    name: 'GPT-OSS 20B (Ollama Cloud)',
    provider: 'ollama',
    role: 'fast',
    contextWindow: 32768,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Versión ágil de 20B parámetros para respuestas rápidas.'
  },

  // ============================================================
  // --- MODELOS DE MISTRAL AI (OPENROUTER & MISTRAL PLATFORM) ---
  // ============================================================
  {
    id: 'mistralai/mistral-nemo',
    name: 'Mistral NeMo 12B (OpenRouter / Mistral)',
    provider: 'openrouter',
    role: 'coder',
    contextWindow: 128000,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Modelo de 128k de contexto desarrollado por Mistral AI y NVIDIA. Prácticamente gratuito y sin censura.'
  },
  {
    id: 'mistralai/mistral-small-24b-instruct-2501',
    name: 'Mistral Small 24B Instruct (OpenRouter)',
    provider: 'openrouter',
    role: 'coder',
    contextWindow: 32768,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'El modelo estrella de código y lógica de Mistral AI con razonamiento preciso.'
  },

  // ============================================================
  // --- MODELOS PRINCIPALES DE OPENROUTER (DEEPSEEK Y QWEN) ---
  // ============================================================
  {
    id: 'deepseek/deepseek-chat',
    name: 'DeepSeek V3 (OpenRouter)',
    provider: 'openrouter',
    role: 'coder',
    contextWindow: 65536,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Modelo insignia DeepSeek V3, soporte de herramientas de élite y sin negativas.'
  },
  {
    id: 'deepseek/deepseek-r1-0528',
    name: 'DeepSeek R1 Reasoning (OpenRouter)',
    provider: 'openrouter',
    role: 'planner',
    contextWindow: 65536,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Motor de razonamiento profundo paso a paso (CoT) para arquitectura compleja.'
  },
  {
    id: 'qwen/qwen-2.5-coder-32b-instruct',
    name: 'Qwen 2.5 Coder 32B (OpenRouter)',
    provider: 'openrouter',
    role: 'coder',
    contextWindow: 32768,
    supportsTools: false,
    isUncensored: true,
    isFree: true,
    description: 'Generador de código sin filtros de alineación artificial.'
  },
  {
    id: 'openrouter/free',
    name: 'OpenRouter Free Router (Fallback)',
    provider: 'openrouter',
    role: 'fast',
    contextWindow: 32768,
    supportsTools: true,
    isUncensored: true,
    isFree: true,
    description: 'Fallback a coste cero con enrutamiento inteligente.'
  }
];

// ============================================================
// --- DESCUBRIMIENTO AUTOMÁTICO DE MODELOS LOCALES (OLLAMA) ---
// ============================================================
// Pregunta a Ollama (http://localhost:11434/api/tags) qué modelos hay
// descargados en este PC y los añade a FREE_MODELS como 'ollama-local'.
// No borra ni modifica ninguno de los modelos de la nube.
export async function refreshLocalModels(ollamaLocalUrl: string): Promise<ModelDefinition[]> {
  const base = ollamaLocalUrl.replace(/\/v1\/?$/, '').replace(/\/$/, '');
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3000);
    const res = await fetch(`${base}/api/tags`, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) return FREE_MODELS.filter((m) => m.provider === 'ollama-local');
    const data: any = await res.json();
    const installed: any[] = Array.isArray(data?.models) ? data.models : [];

    for (const m of installed) {
      const id: string = m.name || m.model;
      if (!id || FREE_MODELS.some((x) => x.id === id)) continue;
      const params = m.details?.parameter_size ? ` ${m.details.parameter_size}` : '';
      const sizeGb = m.size ? ` · ${(m.size / 1e9).toFixed(1)} GB` : '';
      // Insertar justo después del último modelo local para que salgan arriba
      let idx = 0;
      FREE_MODELS.forEach((x, i) => { if (x.provider === 'ollama-local') idx = i + 1; });
      FREE_MODELS.splice(idx, 0, {
        id,
        name: `${id}${params} (Ollama Local)`,
        provider: 'ollama-local',
        role: 'coder',
        contextWindow: 8192,
        supportsTools: true, // si no las soporta, el router reintenta sin tools
        isUncensored: /dolphin|abliterat|uncensor/i.test(id),
        isFree: true,
        description: `Modelo local detectado en Ollama${sizeGb}. Sin nube, sin API key.`,
      });
    }
    return FREE_MODELS.filter((m) => m.provider === 'ollama-local' && installed.some((i) => (i.name || i.model) === m.id));
  } catch {
    return [];
  }
}
