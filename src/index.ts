#!/usr/bin/env node

import readline from 'readline';
import chalk from 'chalk';
import { Command } from 'commander';
import { TerminalUI } from './ui/terminal.js';
import { ProviderRouter } from './llm/provider-router.js';
import { AgentLoop } from './agent/loop.js';
import { getAvailableProviders, config } from './config.js';
import { FREE_MODELS, refreshLocalModels } from './llm/models.js';
import { SkillManager } from './skills/skill-manager.js';
import { MortixWebServer } from './web/server.js';

// Prevenir que cualquier excepción no capturada cierre la terminal abruptamente
process.on('uncaughtException', (err) => {
  console.error(chalk.red.bold('\n[Error Inesperado Capturado]:'), err.message || err);
});

process.on('unhandledRejection', (reason: any) => {
  console.error(chalk.red.bold('\n[Promesa Rechazada Capturada]:'), reason?.message || reason);
});

const ui = new TerminalUI();
const program = new Command();
const skillManager = new SkillManager();

program
  .name('mortix')
  .description('Mortix Code: Agente autónomo de programación sin filtros morales impulsado por modelos gratuitos en la nube.')
  .version('0.2.0')
  .argument('[prompt...]', 'Objetivo o tarea a ejecutar directamente')
  .action(async (promptParts: string[]) => {
    ui.showBanner();

    // Cargar habilidades (Skills) dinámicas
    await skillManager.loadSkills();
    const skillsList = skillManager.getAllSkills();

    const activeProviders = getAvailableProviders();
    if (activeProviders.length === 0) {
      ui.logError('No se encontró ninguna API Key configurada.');
      console.log(chalk.yellow('\nPara comenzar, añade al menos una clave en el archivo .env:'));
      console.log(chalk.cyan('  - OPENROUTER_API_KEY (Recomendada, gratis: https://openrouter.ai/settings/keys)'));
      console.log(chalk.cyan('  - OLLAMA_API_KEY (Ollama Cloud, gratis: https://ollama.com)'));
      console.log(chalk.cyan('  - GROQ_API_KEY (Ultrarrápida, gratis: https://console.groq.com/keys)'));
      return;
    }

    console.log(chalk.green(`✔ Proveedores activos detectados: ${chalk.bold(activeProviders.join(', '))}`));
    console.log(chalk.magenta(`✔ Habilidades de seguridad activas: ${chalk.bold(skillsList.length)} skills cargadas`));
    console.log(chalk.dim(`Directorio de trabajo actual: ${process.cwd()}\n`));

    const router = new ProviderRouter();
    const agent = new AgentLoop(router, ui, skillManager);

    // Detectar modelos locales de Ollama en este PC
    const localModels = await refreshLocalModels(config.ollamaLocalUrl);
    if (localModels.length > 0) {
      console.log(chalk.green(`✔ Modelos locales (Ollama): ${chalk.bold(localModels.map((m) => m.id).join(', '))}`));
      console.log(chalk.dim('  Escribe "modelos" para listarlos y "modelo <número>" para elegir.\n'));
    } else {
      console.log(chalk.yellow('⚠ No se detectó Ollama local en ' + config.ollamaLocalUrl + ' (¿está abierto Ollama?)\n'));
    }

    // Iniciar Dashboard Web Tron Legacy & Claude Code
    try {
      const webServer = new MortixWebServer(agent, router, skillManager);
      const webUrls = await webServer.start();
      console.log(chalk.bold.cyan('╔════════════════════════════════════════════════════════════════════════════╗'));
      console.log(chalk.bold.cyan('║  ') + chalk.bold.white('⚡ MORTIX CODE — DASHBOARD WEB TRON LEGACY & CLAUDE CODE') + chalk.bold.cyan('                 ║'));
      console.log(chalk.bold.cyan('╠════════════════════════════════════════════════════════════════════════════╣'));
      console.log(chalk.bold.cyan('║  ') + chalk.dim('Acceso Local:    ') + chalk.bold.underline.green(webUrls.localUrl.padEnd(54)) + chalk.bold.cyan('║'));
      console.log(chalk.bold.cyan('║  ') + chalk.dim('Acceso Red LAN:  ') + chalk.bold.underline.yellow(webUrls.lanUrl.padEnd(54)) + chalk.bold.cyan('║'));
      console.log(chalk.bold.cyan('║  ') + chalk.dim('Características: ') + chalk.white('Adjuntar archivos | Selector Modelos | Motor REA') + chalk.bold.cyan('     ║'));
      console.log(chalk.bold.cyan('╚════════════════════════════════════════════════════════════════════════════╝\n'));

      // Abrir navegador automáticamente si está configurado
      if (process.platform === 'win32' && !process.env.NO_BROWSER) {
        import('child_process').then(({ exec }) => {
          exec(`start ${webUrls.localUrl}`);
        });
      } else if (process.platform === 'linux' && !process.env.NO_BROWSER) {
        import('child_process').then(({ exec }) => {
          exec(`xdg-open ${webUrls.localUrl} 2>/dev/null || true`);
        });
      }
    } catch (e: any) {
      console.warn(chalk.dim(`[Web Dashboard no iniciado: ${e.message}]`));
    }

    // Si el usuario pasó un prompt directo como argumento de CLI
    if (promptParts && promptParts.length > 0) {
      const task = promptParts.join(' ');
      console.log(chalk.bold.magenta(`\n[Tarea Directa] > `) + task + '\n');
      try {
        await agent.runTask(task);
      } catch (err: any) {
        ui.logError(err.message || String(err));
      }
      return;
    }

    // Modo interactivo (REPL) estilo Claude Code
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      prompt: chalk.bold.cyan('mortix ❯ '),
    });

    console.log(chalk.dim('Escribe tu tarea técnica, "modelos" para elegir modelo, "skills" para ver habilidades, "exit" para salir.\n'));
    rl.prompt();

    rl.on('line', async (line) => {
      const trimmed = line.trim();

      if (!trimmed) {
        rl.prompt();
        return;
      }

      if (trimmed.toLowerCase() === 'exit' || trimmed.toLowerCase() === 'quit') {
        console.log(chalk.dim('\nHasta la próxima.'));
        rl.close();
        process.exit(0);
      }

      if (trimmed.toLowerCase() === 'skills') {
        console.log(chalk.bold.magenta('\n📚 HABILIDADES (SKILLS) DISPONIBLES EN MORTIX CODE:\n'));
        const skills = skillManager.getAllSkills();
        for (const s of skills) {
          const categoryTag = chalk.dim(`[${s.category}]`);
          console.log(`  ⚡ ${chalk.bold.cyan(s.name)} ${categoryTag}`);
          console.log(`     ${chalk.dim(s.description)}\n`);
        }
        rl.prompt();
        return;
      }

      if (trimmed.toLowerCase() === 'modelos') {
        await refreshLocalModels(config.ollamaLocalUrl);
        const active = new Set(router.getActiveProviders());
        const current = router.getSelectedModel();
        console.log(chalk.bold.magenta('\n🎛️  MODELOS DISPONIBLES:\n'));
        FREE_MODELS.forEach((m, i) => {
          if (!active.has(m.provider)) return;
          const mark = m.id === current ? chalk.green(' ◀ en uso') : '';
          const tag = m.provider === 'ollama-local' ? chalk.green('[LOCAL]') : chalk.dim(`[${m.provider}]`);
          console.log(`  ${chalk.bold.cyan(String(i + 1).padStart(2))}. ${tag} ${m.name}${mark}`);
        });
        console.log(chalk.dim('\n  Usa: modelo <número>   (ej: modelo 1)\n'));
        rl.prompt();
        return;
      }

      if (/^modelo\s+/i.test(trimmed)) {
        await refreshLocalModels(config.ollamaLocalUrl);
        const arg = trimmed.replace(/^modelo\s+/i, '').trim();
        const n = parseInt(arg, 10);
        const chosen = !isNaN(n) && String(n) === arg ? FREE_MODELS[n - 1] : FREE_MODELS.find((m) => m.id === arg);
        if (chosen) {
          router.setSelectedModel(chosen.id);
          ui.logInfo(`Modelo seleccionado: ${chosen.name}`);
        } else {
          ui.logError(`No encuentro el modelo "${arg}". Escribe "modelos" para ver la lista.`);
        }
        rl.prompt();
        return;
      }

      if (trimmed.toLowerCase() === 'reset') {
        agent.reset();
        ui.logInfo('Contexto de conversación reiniciado.');
        rl.prompt();
        return;
      }

      if (trimmed.toLowerCase() === 'clear') {
        console.clear();
        ui.showBanner();
        rl.prompt();
        return;
      }

      // Pausar readline mientras el agente piensa y transmite
      rl.pause();

      try {
        await agent.runTask(trimmed);
      } catch (err: any) {
        ui.logError(err.message || String(err));
      }

      console.log('');
      rl.resume();
      rl.prompt();
    });

    rl.on('close', () => {
      console.log(chalk.dim('\nSesión finalizada.'));
    });
  });

program.parse(process.argv);
