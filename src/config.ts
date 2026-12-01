import dotenv from 'dotenv';
import path from 'path';
import os from 'os';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from the current working directory, the project root, or
// (your home directory)\.mortix\.env
const localEnvPath = path.resolve(process.cwd(), '.env');
const projectEnvPath = path.resolve(__dirname, '..', '..', '.env');
const userEnvPath = path.resolve(os.homedir(), '.mortix', '.env');

if (fs.existsSync(localEnvPath)) {
  dotenv.config({ path: localEnvPath });
} else if (fs.existsSync(projectEnvPath)) {
  dotenv.config({ path: projectEnvPath });
} else if (fs.existsSync(userEnvPath)) {
  dotenv.config({ path: userEnvPath });
} else {
  dotenv.config();
}

export interface MortixConfig {
  openrouterApiKey?: string;
  ollamaApiKey?: string;
  ollamaLocalUrl: string;
  groqApiKey?: string;
  sambanovaApiKey?: string;
  hfToken?: string;
  defaultProvider: 'auto' | 'openrouter' | 'ollama' | 'ollama-local' | 'groq' | 'sambanova';
  defaultCoderModel: string;
  defaultPlannerModel: string;
  temperature: number;
  workspaceDir: string;
}

export const config: MortixConfig = {
  openrouterApiKey: process.env.OPENROUTER_API_KEY,
  ollamaApiKey: process.env.OLLAMA_API_KEY,
  ollamaLocalUrl: process.env.OLLAMA_URL || process.env.OLLAMA_LOCAL_URL || 'http://localhost:11434/v1',
  groqApiKey: process.env.GROQ_API_KEY,
  sambanovaApiKey: process.env.SAMBANOVA_API_KEY,
  hfToken: process.env.HF_TOKEN,
  defaultProvider: (process.env.MORTIX_DEFAULT_PROVIDER as any) || 'auto',
  defaultCoderModel: process.env.MORTIX_DEFAULT_CODER_MODEL || 'hf.co/bartowski/Dolphin3.0-Llama3.2-3B-GGUF:Q4_K_M',
  defaultPlannerModel: process.env.MORTIX_DEFAULT_PLANNER_MODEL || 'hf.co/bartowski/Dolphin3.0-Llama3.2-3B-GGUF:Q4_K_M',
  temperature: parseFloat(process.env.MORTIX_TEMPERATURE || '0.2'),
  workspaceDir: process.env.MORTIX_WORKSPACE || process.cwd(),
};

export function getAvailableProviders(): string[] {
  const providers: string[] = ['ollama-local'];
  if (config.openrouterApiKey) providers.push('openrouter');
  if (config.ollamaApiKey) providers.push('ollama');
  if (config.groqApiKey) providers.push('groq');
  if (config.sambanovaApiKey) providers.push('sambanova');
  if (config.hfToken) providers.push('huggingface');
  return providers;
}