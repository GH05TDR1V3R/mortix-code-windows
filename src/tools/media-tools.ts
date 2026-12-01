import fs from 'fs/promises';
import path from 'path';

/**
 * Genera una imagen usando FLUX.1 / SDXL en la nube sin coste.
 */
export async function generateImageTool(args: {
  prompt: string;
  outputPath: string;
  width?: number;
  height?: number;
  model?: 'flux' | 'turbo';
}): Promise<string> {
  const width = args.width || 1024;
  const height = args.height || 1024;
  const model = args.model || 'flux';
  const fullPath = path.resolve(process.cwd(), args.outputPath);

  try {
    const encodedPrompt = encodeURIComponent(args.prompt);
    const seed = Math.floor(Math.random() * 1000000);
    const url = `https://image.pollinations.ai/prompt/${encodedPrompt}?width=${width}&height=${height}&model=${model}&nologo=true&seed=${seed}`;

    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`Error del servidor de imágenes (HTTP ${res.status})`);
    }

    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const dir = path.dirname(fullPath);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(fullPath, buffer);

    return `Imagen generada con éxito con modelo ${model.toUpperCase()} (${width}x${height}) en: ${args.outputPath} [${buffer.length} bytes]`;
  } catch (err: any) {
    return `Error generando imagen: ${err.message || err}`;
  }
}

/**
 * Genera audio de voz / locución en formato MP3 (TTS).
 */
export async function generateSpeechAudioTool(args: {
  text: string;
  outputPath: string;
  lang?: string;
}): Promise<string> {
  const lang = args.lang || 'es';
  const fullPath = path.resolve(process.cwd(), args.outputPath);

  try {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=${lang}&client=tw-ob&q=${encodeURIComponent(args.text)}`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
    });

    if (!res.ok) {
      throw new Error(`Error en el servidor de voz (HTTP ${res.status})`);
    }

    const arrayBuffer = await res.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const dir = path.dirname(fullPath);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(fullPath, buffer);

    return `Audio de voz generado exitosamente en: ${args.outputPath} [${buffer.length} bytes]`;
  } catch (err: any) {
    return `Error generando audio de voz: ${err.message || err}`;
  }
}

/**
 * Genera una pista de música sintetizada algorítmica (Synthwave, Chiptune, Ambient o Techno) en formato WAV real.
 */
export async function generateSynthMusicTool(args: {
  outputPath: string;
  style?: 'synthwave' | 'chiptune' | 'ambient' | 'techno';
  durationSeconds?: number;
  bpm?: number;
}): Promise<string> {
  const style = args.style || 'synthwave';
  const duration = Math.min(60, Math.max(3, args.durationSeconds || 10));
  const bpm = args.bpm || (style === 'ambient' ? 80 : style === 'synthwave' ? 120 : 135);
  const sampleRate = 44100;
  const numSamples = Math.floor(sampleRate * duration);
  const fullPath = path.resolve(process.cwd(), args.outputPath);

  try {
    const pcmData = new Int16Array(numSamples);
    const beatDuration = 60 / bpm;

    // Escalas musicales
    const minorPentatonic = [220, 261.63, 293.66, 329.63, 392.0]; // La menor
    const synthNotes = [110, 130.81, 146.83, 164.81, 196.0, 220, 261.63, 329.63];

    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      const beat = (t / beatDuration) % 4;
      let sample = 0;

      if (style === 'synthwave') {
        // Bassline arpegiado
        const noteIdx = Math.floor((t / (beatDuration / 4)) % synthNotes.length);
        const freq = synthNotes[noteIdx] || 110;
        const bass = Math.sin(2 * Math.PI * freq * t) * 0.4;

        // Kick drum en cada tiempo
        const beatFraction = beat % 1;
        const kick = Math.sin(2 * Math.PI * 60 * Math.exp(-beatFraction * 20) * t) * Math.exp(-beatFraction * 8);

        // Lead synth suave
        const leadFreq = minorPentatonic[Math.floor(t * 2) % minorPentatonic.length]! * 2;
        const lead = Math.sin(2 * Math.PI * leadFreq * t) * 0.25;

        sample = (bass + kick * 0.6 + lead) * 0.7;
      } else if (style === 'chiptune') {
        // Onda cuadrada retro 8-bit
        const noteIdx = Math.floor((t * 8) % minorPentatonic.length);
        const freq = (minorPentatonic[noteIdx] || 440) * 2;
        const square = Math.sin(2 * Math.PI * freq * t) > 0 ? 0.3 : -0.3;
        sample = square;
      } else if (style === 'techno') {
        // Kick contundente 4-on-the-floor
        const beatFrac = beat % 1;
        const kick = Math.sin(2 * Math.PI * 70 * Math.exp(-beatFrac * 25) * t) * Math.exp(-beatFrac * 6);
        const hihat = (beatFrac > 0.5 ? (Math.random() * 2 - 1) : 0) * 0.15;
        const bass = Math.sin(2 * Math.PI * 55 * t) * 0.4;
        sample = kick * 0.7 + hihat + bass * 0.3;
      } else {
        // Ambient relajante (ondas sinusoidales superpuestas con modulación)
        const pad1 = Math.sin(2 * Math.PI * 220 * t + Math.sin(t * 0.5) * 2) * 0.3;
        const pad2 = Math.sin(2 * Math.PI * 329.63 * t + Math.cos(t * 0.3) * 1.5) * 0.25;
        sample = (pad1 + pad2) * 0.6;
      }

      // Evitar distorsión clipping
      sample = Math.max(-1, Math.min(1, sample));
      pcmData[i] = Math.floor(sample * 32767);
    }

    // Construir cabecera WAV estándar de 44 bytes
    const wavBuffer = Buffer.alloc(44 + pcmData.byteLength);
    wavBuffer.write('RIFF', 0);
    wavBuffer.writeUInt32LE(36 + pcmData.byteLength, 4);
    wavBuffer.write('WAVE', 8);
    wavBuffer.write('fmt ', 12);
    wavBuffer.writeUInt32LE(16, 16); // Tamaño subchunk
    wavBuffer.writeUInt16LE(1, 20); // PCM audio
    wavBuffer.writeUInt16LE(1, 22); // Mono (1 canal)
    wavBuffer.writeUInt32LE(sampleRate, 24);
    wavBuffer.writeUInt32LE(sampleRate * 2, 28); // Byte rate
    wavBuffer.writeUInt16LE(2, 32); // Block align
    wavBuffer.writeUInt16LE(16, 34); // Bits por sample
    wavBuffer.write('data', 36);
    wavBuffer.writeUInt32LE(pcmData.byteLength, 40);

    // Escribir muestras PCM
    Buffer.from(pcmData.buffer).copy(wavBuffer, 44);

    const dir = path.dirname(fullPath);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(fullPath, wavBuffer);

    return `Pista musical generada en estilo ${style.toUpperCase()} (${duration}s @ ${bpm} BPM) en: ${args.outputPath} [${wavBuffer.length} bytes]`;
  } catch (err: any) {
    return `Error generando música: ${err.message || err}`;
  }
}
