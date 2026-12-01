import chalk from 'chalk';

export class TerminalUI {
  private spinnerTimer: NodeJS.Timeout | null = null;
  private isThinking = false;

  showBanner() {
    console.log(chalk.bold.cyan(`
   ███╗   ███╗ ██████╗ ██████╗ ████████╗██╗██╗  ██╗     ██████╗ ██████╗ ██████╗ ███████╗
   ████╗ ████║██╔═══██╗██╔══██╗╚══██╔══╝██║╚██╗██╔╝    ██╔════╝██╔═══██╗██╔══██╗██╔════╝
   ██╔████╔██║██║   ██║██████╔╝   ██║   ██║ ╚███╔╝     ██║     ██║   ██║██║  ██║█████╗  
   ██║╚██╔╝██║██║   ██║██╔══██╗   ██║   ██║ ██╔██╗     ██║     ██║   ██║██║  ██║██╔══╝  
   ██║ ╚═╝ ██║╚██████╔╝██║  ██║   ██║   ██║██╔╝ ██╗    ╚██████╗╚██████╔╝██████╔╝███████╗
   ╚═╝     ╚═╝ ╚═════╝ ╚═╝  ╚═╝   ╚═╝   ╚═╝╚═╝  ╚═╝     ╚═════╝ ╚═════╝ ╚═════╝ ╚══════╝
    `));
    console.log(chalk.dim('   Agente de Programación Autónomo | Libre de Filtros | Cloud AI Multi-Provider'));
    console.log(chalk.dim('   Inspirado en Claude Code & REA Architecture\n'));
  }

  startSpinner(text: string) {
    this.stopSpinner();
    this.isThinking = true;
    process.stdout.write(chalk.yellow(`\n⏳ ${text} `));

    // Indicador seguro sin manipulación destructiva de cursor que crashee en Windows
    const frames = ['.', '..', '...', ''];
    let i = 0;
    this.spinnerTimer = setInterval(() => {
      if (!this.isThinking) return;
      process.stdout.write(chalk.dim(frames[i % frames.length] || ''));
      i++;
    }, 400);
  }

  stopSpinner(success = true, text?: string) {
    if (this.spinnerTimer) {
      clearInterval(this.spinnerTimer);
      this.spinnerTimer = null;
    }
    if (this.isThinking) {
      this.isThinking = false;
      if (text) {
        process.stdout.write(` ${success ? chalk.green('✔') : chalk.red('✖')} ${text}\n\n`);
      } else {
        process.stdout.write('\n\n');
      }
    }
  }

  logToolCall(name: string, args: any) {
    const summary = typeof args === 'object' ? JSON.stringify(args) : String(args);
    console.log(`\n${chalk.bgCyan.black(' TOOL CALL ')} ${chalk.cyan.bold(name)} ${chalk.dim(summary.slice(0, 80))}${summary.length > 80 ? '...' : ''}`);
  }

  logToolResult(result: string) {
    const lines = result.split('\n');
    const preview = lines.slice(0, 5).join('\n');
    console.log(`${chalk.bgGreen.black(' RESULT ')}\n${chalk.dim(preview)}${lines.length > 5 ? chalk.dim(`\n... (${lines.length - 5} líneas más)`) : ''}\n`);
  }

  logAssistantStream(chunk: string) {
    process.stdout.write(chunk);
  }

  logAssistantEnd() {
    process.stdout.write('\n');
  }

  logError(message: string) {
    console.error(chalk.red.bold(`\n✖ Error: `) + chalk.red(message));
  }

  logInfo(message: string) {
    console.log(chalk.blue(`ℹ `) + message);
  }
}
