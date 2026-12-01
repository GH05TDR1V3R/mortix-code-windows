import { readFileTool, writeFileTool, editFileTool, listDirTool } from './file-tools.js';
import { runCommandTool } from './bash-tools.js';
import { generateImageTool, generateSpeechAudioTool, generateSynthMusicTool } from './media-tools.js';
import { webSearchTool, fetchUrlTool, weatherTool, sportsScoresTool } from './web-tools.js';
import { reaAnalyzeTool, reaDecompileTool, reaInspectJsTool, reaSearchTool, reaCliTool } from './rea-tools.js';

export const MORTIX_TOOLS = [
  // --- HERRAMIENTAS DE INTERNET ---
  {
    type: 'function',
    function: {
      name: 'web_search',
      description: 'Busca en internet (DuckDuckGo). Úsala para noticias, eventos, datos actuales o cualquier cosa que no sepas con seguridad.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Texto a buscar.' },
          maxResults: { type: 'number', description: 'Número de resultados (por defecto 6).' },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'fetch_url',
      description: 'Descarga una página web y devuelve su texto. Úsala para leer un resultado de web_search.',
      parameters: {
        type: 'object',
        properties: { url: { type: 'string', description: 'URL completa (https://...).' } },
        required: ['url'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_weather',
      description: 'Tiempo actual y previsión de 4 días de una ciudad (Open-Meteo).',
      parameters: {
        type: 'object',
        properties: { location: { type: 'string', description: 'City name, for example "London". If omitted, uses MORTIX_CITY or asks you to provide a city.' } },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'sports_scores',
      description: 'Marcadores y partidos de la jornada actual (ESPN). Ligas: laliga, segunda, premier, champions, europa, serie a, bundesliga, ligue 1, nba, euroliga, nfl, f1, motogp, atp, wta.',
      parameters: {
        type: 'object',
        properties: {
          league: { type: 'string', description: 'Liga o competición (por defecto laliga).' },
          team: { type: 'string', description: 'Optional team filter, using the English name ESPN expects, for example "Arsenal" or "Real Madrid".' },
        },
      },
    },
  },
  // --- HERRAMIENTAS DE CÓDIGO Y ARCHIVOS ---
  {
    type: 'function',
    function: {
      name: 'read_file',
      description: 'Lee el contenido de un archivo de texto o código. Permite especificar rangos de líneas.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Ruta relativa o absoluta del archivo.' },
          startLine: { type: 'number', description: 'Línea de inicio opcional (base 1).' },
          endLine: { type: 'number', description: 'Línea final opcional (inclusiva).' },
        },
        required: ['path'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'write_file',
      description: 'Crea un archivo nuevo o sobreescribe uno existente con el contenido dado.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Ruta del archivo a crear.' },
          content: { type: 'string', description: 'Contenido completo del archivo.' },
          overwrite: { type: 'boolean', description: 'Si es true, reemplaza el archivo si ya existe.' },
        },
        required: ['path', 'content'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'edit_file',
      description: 'Edita un archivo existente reemplazando exactamente un fragmento de texto (target) por uno nuevo (replacement). Estilo Claude Code.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Ruta del archivo a modificar.' },
          target: { type: 'string', description: 'Fragmento exacto a buscar en el archivo original.' },
          replacement: { type: 'string', description: 'Fragmento de reemplazo.' },
        },
        required: ['path', 'target', 'replacement'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'list_dir',
      description: 'Lista los archivos y carpetas en un directorio del proyecto.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Directorio a listar (por defecto ".")' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'run_command',
      description: 'Ejecuta un comando en la terminal (PowerShell o Bash). Úsalo para compilar, probar, instalar paquetes o ejecutar scripts.',
      parameters: {
        type: 'object',
        properties: {
          command: { type: 'string', description: 'Comando a ejecutar en la terminal.' },
          timeoutMs: { type: 'number', description: 'Tiempo límite en milisegundos (por defecto 30000).' },
        },
        required: ['command'],
      },
    },
  },

  // --- HERRAMIENTAS MULTIMEDIA (IMAGEN, AUDIO Y MÚSICA) ---
  {
    type: 'function',
    function: {
      name: 'generate_image',
      description: 'Genera una imagen o arte conceptual de alta definición mediante FLUX.1 en la nube y la guarda en la ruta indicada.',
      parameters: {
        type: 'object',
        properties: {
          prompt: { type: 'string', description: 'Descripción detallada de la imagen a generar (en inglés o español).' },
          outputPath: { type: 'string', description: 'Ruta donde guardar la imagen (ej: "logo.png" o "C:\\Users\\...\\foto.jpg").' },
          width: { type: 'number', description: 'Ancho en píxeles (ej: 1024).' },
          height: { type: 'number', description: 'Alto en píxeles (ej: 1024).' },
          model: { type: 'string', enum: ['flux', 'turbo'], description: 'Modelo a usar (flux por defecto para máxima calidad).' },
        },
        required: ['prompt', 'outputPath'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'generate_speech',
      description: 'Convierte texto en un archivo de audio de voz humana (Text-To-Speech) en formato MP3.',
      parameters: {
        type: 'object',
        properties: {
          text: { type: 'string', description: 'Texto que se locutará.' },
          outputPath: { type: 'string', description: 'Ruta del archivo de audio resultante (ej: "saludo.mp3").' },
          lang: { type: 'string', description: 'Código de idioma (ej: "es" para español, "en" para inglés).' },
        },
        required: ['text', 'outputPath'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'generate_music',
      description: 'Genera una pista de música sintetizada real (Synthwave, Chiptune 8-bit, Ambient, Techno) y la guarda como archivo WAV reproducible.',
      parameters: {
        type: 'object',
        properties: {
          outputPath: { type: 'string', description: 'Ruta del archivo de audio .wav (ej: "musica_juego.wav").' },
          style: {
            type: 'string',
            enum: ['synthwave', 'chiptune', 'ambient', 'techno'],
            description: 'Estilo musical (synthwave por defecto).'
          },
          durationSeconds: { type: 'number', description: 'Duración en segundos (por defecto 10, máximo 60).' },
          bpm: { type: 'number', description: 'Tempo en pulsos por minuto (ej: 120).' },
        },
        required: ['outputPath'],
      },
    },
  },
  // --- HERRAMIENTAS DE INGENIERÍA INVERSA (REA - Reverse Engineer Anything) ---
  {
    type: 'function',
    function: {
      name: 'rea_analyze',
      description: 'Analiza un binario ejecutable (PE/ELF/Mach-O), APK, paquete o base de datos de análisis con REA (morluto/rea) obteniendo visión técnica y arquitectura con evidencia estática.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Ruta relativa o absoluta del archivo o ejecutable a analizar.' },
          format: { type: 'string', enum: ['md', 'json', 'toon'], description: 'Formato de salida (md por defecto).' },
        },
        required: ['path'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'rea_decompile',
      description: 'Descompila código binario o una función específica a pseudocódigo legible utilizando los motores de descompilación de REA.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Ruta del archivo binario ejecutable o librería.' },
          procedure: { type: 'string', description: 'Nombre de la función o dirección de memoria a descompilar (opcional).' },
          format: { type: 'string', enum: ['md', 'json'], description: 'Formato de salida (md por defecto).' },
        },
        required: ['path'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'rea_inspect_js',
      description: 'Inspecciona estáticamente aplicaciones Electron (.asar) o directorios de código JavaScript recuperando puntos de entrada y módulos.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Ruta al archivo .asar o directorio con la aplicación JavaScript/Electron.' },
          format: { type: 'string', enum: ['md', 'json'], description: 'Formato de salida (md por defecto).' },
        },
        required: ['path'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'rea_search',
      description: 'Busca cadenas de texto, nombres de procedimientos o referencias dentro de un binario analizado por REA.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Ruta del archivo binario o proyecto.' },
          query: { type: 'string', description: 'Término, cadena o símbolo a buscar.' },
        },
        required: ['path', 'query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'rea_cli',
      description: 'Ejecuta cualquier subcomando avanzado del CLI oficial de REA (morluto/rea) (ej: "capabilities", "inspect-pe-resources <path>", "extract-artifact <path>").',
      parameters: {
        type: 'object',
        properties: {
          command: { type: 'string', description: 'Subcomando y argumentos para REA.' },
        },
        required: ['command'],
      },
    },
  },
];

export async function executeTool(name: string, args: any): Promise<string> {
  switch (name) {
    case 'web_search':
      return await webSearchTool(args);
    case 'fetch_url':
      return await fetchUrlTool(args);
    case 'get_weather':
      return await weatherTool(args);
    case 'sports_scores':
      return await sportsScoresTool(args);
    case 'read_file':
      return await readFileTool(args);
    case 'write_file':
      return await writeFileTool(args);
    case 'edit_file':
      return await editFileTool(args);
    case 'list_dir':
      return await listDirTool(args);
    case 'run_command':
      return await runCommandTool(args);
    case 'generate_image':
      return await generateImageTool(args);
    case 'generate_speech':
      return await generateSpeechAudioTool(args);
    case 'generate_music':
      return await generateSynthMusicTool(args);
    case 'rea_analyze':
      return await reaAnalyzeTool(args);
    case 'rea_decompile':
      return await reaDecompileTool(args);
    case 'rea_inspect_js':
      return await reaInspectJsTool(args);
    case 'rea_search':
      return await reaSearchTool(args);
    case 'rea_cli':
      return await reaCliTool(args);
    default:
      return `Error: Herramienta desconocida "${name}".`;
  }
}
