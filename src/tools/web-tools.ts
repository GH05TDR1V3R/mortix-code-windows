// ============================================================
// MORTIX CODE — HERRAMIENTAS DE INTERNET (sin API keys)
//  - web_search    : DuckDuckGo (HTML)
//  - fetch_url     : descarga una web y la pasa a texto
//  - get_weather   : Open-Meteo (tiempo actual + 3 días)
//  - sports_scores : marcadores ESPN (fútbol, NBA, F1...)
// ============================================================

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';

async function getText(url: string, timeoutMs = 12000): Promise<string> {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { 'User-Agent': UA, 'Accept-Language': 'es-ES,es;q=0.9,en;q=0.8' },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(t);
  }
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(parseInt(n, 10)));
}

function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<(br|p|div|li|h\d|tr)[^>]*>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
  )
    .replace(/[ \t]+/g, ' ')
    .replace(/\n\s*\n+/g, '\n')
    .trim();
}

// ---------------- BÚSQUEDA WEB ----------------
export async function webSearchTool(args: { query: string; maxResults?: number }): Promise<string> {
  const q = (args?.query || '').trim();
  if (!q) return 'Error: falta "query".';
  const max = Math.min(args.maxResults || 6, 10);
  try {
    const html = await getText(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}&kl=es-es`);
    const results: { title: string; url: string; snippet: string }[] = [];
    const re = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?(?:class="result__snippet"[^>]*>([\s\S]*?)<\/a>)?/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(html)) && results.length < max) {
      let url = decodeEntities(m[1]);
      const uddg = url.match(/[?&]uddg=([^&]+)/);
      if (uddg) url = decodeURIComponent(uddg[1]);
      if (url.startsWith('//')) url = 'https:' + url;
      if (/duckduckgo\.com\/y\.js/.test(url)) continue; // anuncios
      results.push({
        title: htmlToText(m[2]),
        url,
        snippet: htmlToText(m[3] || ''),
      });
    }
    if (results.length === 0) return `Sin resultados para "${q}".`;
    return (
      `Resultados de búsqueda para "${q}":\n\n` +
      results.map((r, i) => `${i + 1}. ${r.title}\n   ${r.url}\n   ${r.snippet}`).join('\n\n')
    );
  } catch (e: any) {
    return `Error buscando en internet: ${e.message || e}`;
  }
}

// ---------------- LEER UNA WEB ----------------
export async function fetchUrlTool(args: { url: string; maxChars?: number }): Promise<string> {
  const url = (args?.url || '').trim();
  if (!/^https?:\/\//i.test(url)) return 'Error: la URL debe empezar por http:// o https://';
  try {
    const raw = await getText(url, 15000);
    const text = /<html|<body|<div/i.test(raw) ? htmlToText(raw) : raw;
    const max = args.maxChars || 6000;
    return `Contenido de ${url}:\n\n${text.slice(0, max)}${text.length > max ? '\n\n[...recortado]' : ''}`;
  } catch (e: any) {
    return `Error leyendo ${url}: ${e.message || e}`;
  }
}

// ---------------- TIEMPO ----------------
const WMO: Record<number, string> = {
  0: 'despejado', 1: 'mayormente despejado', 2: 'parcialmente nuboso', 3: 'cubierto',
  45: 'niebla', 48: 'niebla con escarcha', 51: 'llovizna débil', 53: 'llovizna', 55: 'llovizna intensa',
  61: 'lluvia débil', 63: 'lluvia', 65: 'lluvia fuerte', 66: 'lluvia helada', 67: 'lluvia helada fuerte',
  71: 'nieve débil', 73: 'nieve', 75: 'nieve fuerte', 77: 'granizo fino',
  80: 'chubascos débiles', 81: 'chubascos', 82: 'chubascos fuertes', 85: 'chubascos de nieve', 86: 'nevadas fuertes',
  95: 'tormenta', 96: 'tormenta con granizo', 99: 'tormenta fuerte con granizo',
};

export async function weatherTool(args: { location?: string }): Promise<string> {
  const loc = (args?.location || process.env.MORTIX_CITY || '').trim();
  if (!loc) return 'Please provide a city name, or set MORTIX_CITY in your .env file to (your city name).';
  try {
    const geo = JSON.parse(
      await getText(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(loc)}&count=1&language=es&format=json`)
    );
    const p = geo?.results?.[0];
    if (!p) return `No encuentro la ubicación "${loc}".`;
    const w = JSON.parse(
      await getText(
        `https://api.open-meteo.com/v1/forecast?latitude=${p.latitude}&longitude=${p.longitude}` +
          `&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m` +
          `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
          `&timezone=auto&forecast_days=4`
      )
    );
    const c = w.current;
    const d = w.daily;
    const lugar = [p.name, p.admin1, p.country].filter(Boolean).join(', ');
    let out = `Tiempo en ${lugar} (fuente: Open-Meteo, ${c.time}):\n`;
    out += `Ahora: ${WMO[c.weather_code] || 'código ' + c.weather_code}, ${c.temperature_2m} °C (sensación ${c.apparent_temperature} °C), humedad ${c.relative_humidity_2m}%, viento ${c.wind_speed_10m} km/h, precipitación ${c.precipitation} mm.\n\nPrevisión:\n`;
    for (let i = 0; i < d.time.length; i++) {
      out += `- ${d.time[i]}: ${WMO[d.weather_code[i]] || d.weather_code[i]}, ${d.temperature_2m_min[i]}–${d.temperature_2m_max[i]} °C, prob. lluvia ${d.precipitation_probability_max[i]}%\n`;
    }
    return out;
  } catch (e: any) {
    return `Error consultando el tiempo: ${e.message || e}`;
  }
}

// ---------------- DEPORTES ----------------
const LEAGUES: Record<string, string> = {
  laliga: 'soccer/esp.1', 'la liga': 'soccer/esp.1', liga: 'soccer/esp.1',
  segunda: 'soccer/esp.2', 'copa del rey': 'soccer/esp.copa_del_rey',
  premier: 'soccer/eng.1', champions: 'soccer/uefa.champions', europa: 'soccer/uefa.europa',
  'serie a': 'soccer/ita.1', bundesliga: 'soccer/ger.1', ligue1: 'soccer/fra.1', 'ligue 1': 'soccer/fra.1',
  mundial: 'soccer/fifa.world', nba: 'basketball/nba', euroliga: 'basketball/euroleague',
  nfl: 'football/nfl', f1: 'racing/f1', 'formula 1': 'racing/f1', 'fórmula 1': 'racing/f1',
  motogp: 'racing/motogp', atp: 'tennis/atp', wta: 'tennis/wta',
};

export function detectLeague(text: string): string | null {
  const t = text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const keys = Object.keys(LEAGUES).sort((a, b) => b.length - a.length);
  for (const k of keys) if (t.includes(k)) return k;
  if (/betis|sevilla fc|\bsevilla\b.*(partido|jug|gan)|madrid|bar[cç]a|barcelona|atl[eé]tico|athletic|valencia|villarreal|real sociedad/.test(t)) return 'laliga';
  return null;
}

export async function sportsScoresTool(args: { league?: string; team?: string }): Promise<string> {
  const key = (args?.league || 'laliga').toLowerCase().trim();
  const slug = LEAGUES[key] || key;
  try {
    const data = JSON.parse(await getText(`https://site.api.espn.com/apis/site/v2/sports/${slug}/scoreboard`));
    let events: any[] = data?.events || [];
    const team = (args?.team || '').toLowerCase().trim();
    if (team) events = events.filter((e) => (e.name || '').toLowerCase().includes(team) || (e.shortName || '').toLowerCase().includes(team));
    if (events.length === 0) return `No hay partidos/eventos en el marcador actual de ${key}${team ? ' para ' + team : ''}. Prueba con web_search.`;
    const lines = events.slice(0, 20).map((e) => {
      const comp = e.competitions?.[0];
      const st = e.status?.type?.description || '';
      const fecha = new Date(e.date).toLocaleString('es-ES', { timeZone: 'Europe/Madrid' });
      const cs = comp?.competitors || [];
      if (cs.length === 2) {
        const home = cs.find((c: any) => c.homeAway === 'home') || cs[0];
        const away = cs.find((c: any) => c.homeAway === 'away') || cs[1];
        return `- ${home.team?.displayName} ${home.score ?? ''} - ${away.score ?? ''} ${away.team?.displayName} | ${st} | ${fecha}`;
      }
      return `- ${e.name} | ${st} | ${fecha}`;
    });
    return `Marcador ${data?.leagues?.[0]?.name || key} (fuente: ESPN):\n` + lines.join('\n');
  } catch (e: any) {
    return `Error consultando deportes (${key}): ${e.message || e}`;
  }
}

// ---------------- AUTO-CONTEXTO ----------------
// Para modelos locales pequeños que no saben usar herramientas: si la
// pregunta es de actualidad, se busca antes y se le pasa el resultado.
export async function autoInternetContext(goal: string): Promise<string | null> {
  // Quitar tildes: \b de JS no reconoce letras acentuadas como parte de palabra
  const t = goal.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const parts: string[] = [];

  if (/\b(tiempo|clima|temperatura|llover|lluvia|llueve|calor|fr[ií]o|previsi[oó]n|grados)\b/.test(t) &&
      !/\b(tiempo de ejecuci|timeout|complejidad)/.test(t)) {
    const m = goal.match(/\b(?:en|de|para)\s+([A-ZÁÉÍÓÚÑ][\wÁÉÍÓÚÑáéíóúñ\-]+(?:\s+(?:de\s+)?[A-ZÁÉÍÓÚÑ][\wÁÉÍÓÚÑáéíóúñ\-]+)*)/);
    parts.push(await weatherTool({ location: m?.[1] }));
  }

  const league = detectLeague(t);
  const isWeather = parts.length > 0;
  if (/\b(partido|partidos|resultado|resultados|marcador|gan[oó]|perdi[oó]|empat[oó]|qued[oó]|juega|jug[oó]|jornada|clasificaci[oó]n|liga|gol|goles|carrera|gran premio|f[uú]tbol|baloncesto|tenis)\b/.test(t)) {
    if (league) parts.push(await sportsScoresTool({ league }));
    parts.push(await webSearchTool({ query: goal, maxResults: 5 }));
  } else if (!isWeather && /\b(hoy|ahora|actual|actualmente|[uú]ltim[oa]s?|noticias?|precio|cotizaci[oó]n|qui[eé]n es el|qui[eé]n gan[oó]|cu[aá]ndo es|este a[nñ]o|esta semana|202\d)\b/.test(t)) {
    parts.push(await webSearchTool({ query: goal, maxResults: 6 }));
  }

  if (parts.length === 0) return null;
  if (parts.every((p) => p.startsWith('Error'))) {
    return 'AVISO: se intentó consultar internet para esta pregunta pero no hubo conexión. Díselo al usuario y no inventes datos.';
  }
  const now = new Date().toLocaleString('es-ES', { timeZone: 'Europe/Madrid', dateStyle: 'full', timeStyle: 'short' });
  return `DATOS DE INTERNET OBTENIDOS AHORA MISMO (${now}). Úsalos para responder y cita la fuente; no inventes datos que no estén aquí:\n\n${parts.join('\n\n---\n\n')}`;
}
