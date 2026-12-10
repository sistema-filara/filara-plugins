// Onde fica cada coisa no computador de quem usa o plugin Filara Conteúdo.
//
// Pasta de trabalho (projetos, vídeos, exports): FILARA_CONTEUDO, ou ~/Filara Conteudo.
//   Fica fora do OneDrive de propósito: os projetos de vídeo passam de vários GB.
// Chaves: FILARA_ENV (arquivo .env), ou ~/.filara/conteudo.env.
//   Variável de ambiente já definida vale mais que o arquivo. Nunca imprimir valor de chave.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const FERRAMENTAS = path.dirname(fileURLToPath(import.meta.url));
export const PLUGIN = path.dirname(FERRAMENTAS);
export const PAINEL = path.join(FERRAMENTAS, 'painel-video');
export const TRABALHO = path.resolve(process.env.FILARA_CONTEUDO || path.join(os.homedir(), 'Filara Conteudo'));
export const PROJETOS = path.join(TRABALHO, 'projetos');
export const ARQUIVO_ENV = path.resolve(process.env.FILARA_ENV || path.join(os.homedir(), '.filara', 'conteudo.env'));

// Caminho de projeto: aceita "nome", "projetos/nome" ou caminho completo.
export function pastaProjeto(nomeOuCaminho) {
  if (!nomeOuCaminho) return null;
  if (path.isAbsolute(nomeOuCaminho)) return nomeOuCaminho;
  const rel = nomeOuCaminho.replace(/^projetos[\\/]/, '');
  return path.join(PROJETOS, rel);
}

let cache;
export function lerEnv() {
  if (cache) return cache;
  const env = {};
  try {
    for (const l of fs.readFileSync(ARQUIVO_ENV, 'utf8').split(/\r?\n/)) {
      const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(l);
      if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, '');
    }
  } catch { /* sem arquivo: só variáveis de ambiente */ }
  for (const [k, v] of Object.entries(process.env)) if (/^[A-Z0-9_]+$/.test(k) && v) env[k] = v;
  return (cache = env);
}

// Lê as chaves pedidas; se faltar alguma, explica onde colocar e sai.
export function exigir(...nomes) {
  const env = lerEnv();
  const faltam = nomes.filter((n) => !env[n]);
  if (faltam.length) {
    console.error(`Faltam chaves: ${faltam.join(', ')}.`);
    console.error(`Coloque no arquivo ${ARQUIVO_ENV} (uma por linha, NOME=valor) ou aponte FILARA_ENV para outro .env.`);
    process.exit(1);
  }
  return env;
}
