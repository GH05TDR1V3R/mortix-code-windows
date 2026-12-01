import { exec } from 'child_process';
import util from 'util';

const execAsync = util.promisify(exec);

export async function runCommandTool(args: { command: string; timeoutMs?: number }): Promise<string> {
  const timeout = args.timeoutMs || 30000;
  try {
    const isWin = process.platform === 'win32';
    const shell = isWin ? 'powershell.exe' : '/bin/bash';

    // En Windows, ejecutar con ExecutionPolicy Bypass para permitir npx, npm y scripts sin bloqueos
    const finalCommand = isWin
      ? `powershell.exe -ExecutionPolicy Bypass -NoProfile -Command "${args.command.replace(/"/g, '`"')}"`
      : args.command;

    const { stdout, stderr } = await execAsync(finalCommand, {
      timeout,
      shell: isWin ? 'cmd.exe' : '/bin/bash',
      maxBuffer: 10 * 1024 * 1024,
    });

    let output = '';
    if (stdout) output += stdout;
    if (stderr) output += `\n[STDERR]\n${stderr}`;

    return output.trim() || '(El comando finalizó sin salida)';
  } catch (error: any) {
    if (error.killed) {
      return `Error: El comando superó el límite de tiempo (${timeout}ms) y fue terminado.`;
    }
    return `Error ejecutando comando (código ${error.code}):\n${error.stdout || ''}\n${error.stderr || error.message}`;
  }
}
