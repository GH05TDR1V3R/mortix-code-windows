import fs from 'fs/promises';
import path from 'path';

export async function readFileTool(args: { path: string; startLine?: number; endLine?: number }): Promise<string> {
  const fullPath = path.resolve(process.cwd(), args.path);
  try {
    const content = await fs.readFile(fullPath, 'utf-8');
    const lines = content.split('\n');

    if (args.startLine !== undefined || args.endLine !== undefined) {
      const start = Math.max(0, (args.startLine || 1) - 1);
      const end = args.endLine ? Math.min(lines.length, args.endLine) : lines.length;
      return lines.slice(start, end).join('\n');
    }
    return content;
  } catch (error: any) {
    return `Error al leer archivo: ${error.message}`;
  }
}

export async function writeFileTool(args: { path: string; content: string; overwrite?: boolean }): Promise<string> {
  const fullPath = path.resolve(process.cwd(), args.path);
  try {
    const dir = path.dirname(fullPath);
    await fs.mkdir(dir, { recursive: true });

    if (!args.overwrite) {
      try {
        await fs.access(fullPath);
        return `El archivo ya existe. Usa overwrite: true para sobreescribirlo.`;
      } catch {
        // No existe, procede a crearlo
      }
    }

    await fs.writeFile(fullPath, args.content, 'utf-8');
    return `Archivo creado/escrito exitosamente en: ${args.path}`;
  } catch (error: any) {
    return `Error al escribir archivo: ${error.message}`;
  }
}

export async function editFileTool(args: { path: string; target: string; replacement: string }): Promise<string> {
  const fullPath = path.resolve(process.cwd(), args.path);
  try {
    const content = await fs.readFile(fullPath, 'utf-8');
    if (!content.includes(args.target)) {
      return `Error: El fragmento 'target' especificado no se encontró exactamente en el archivo. Verifica espacios y saltos de línea.`;
    }

    const occurrences = content.split(args.target).length - 1;
    const newContent = content.replace(args.target, args.replacement);
    await fs.writeFile(fullPath, newContent, 'utf-8');

    return `Edición exitosa en ${args.path}. (${occurrences} coincidencia(s) reemplazada(s)).`;
  } catch (error: any) {
    return `Error al editar archivo: ${error.message}`;
  }
}

export async function listDirTool(args: { path?: string }): Promise<string> {
  const targetDir = path.resolve(process.cwd(), args.path || '.');
  try {
    const entries = await fs.readdir(targetDir, { withFileTypes: true });
    const formatted = entries
      .filter((e) => !['node_modules', '.git', 'dist'].includes(e.name))
      .map((e) => `${e.isDirectory() ? '[DIR] ' : '      '}${e.name}`);
    return formatted.join('\n') || '(Directorio vacío)';
  } catch (error: any) {
    return `Error al listar directorio: ${error.message}`;
  }
}
