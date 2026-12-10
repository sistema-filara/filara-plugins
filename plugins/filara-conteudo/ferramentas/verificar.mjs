#!/usr/bin/env node
// Confere se este computador está pronto pro fluxo de conteúdo e cria a pasta de trabalho.
// Uso: node verificar.mjs        (nunca imprime o valor de uma chave, só se ela existe)
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { TRABALHO, PROJETOS, ARQUIVO_ENV, lerEnv } from './config.mjs';

const linhas = [];
let faltou = false;
const ok = (nome, cond, dica) => { linhas.push(`${cond ? 'OK   ' : 'FALTA'} ${nome}${cond || !dica ? '' : `  -> ${dica}`}`); if (!cond) faltou = true; };
const roda = (cmd, args) => { const r = spawnSync([cmd, ...args].join(' '), { encoding: 'utf8', shell: true }); return r.status === 0 ? (r.stdout || r.stderr || '').trim() : null; };

const node = Number(process.versions.node.split('.')[0]);
ok(`Node ${process.versions.node}`, node >= 20, 'instale o Node 20 ou mais novo');
ok('ffmpeg', !!roda('ffmpeg', ['-version']), 'rode instalar/instalar.ps1');
ok('ffprobe', !!roda('ffprobe', ['-version']), 'vem junto com o ffmpeg');
const py = roda('python', ['--version']);
ok(`Python ${py ? py.replace('Python ', '') : ''}`.trim(), !!py, 'rode instalar/instalar.ps1');
ok('yt-dlp (python -m yt_dlp)', !!(py && roda('python', ['-m', 'yt_dlp', '--version'])), 'python -m pip install -U yt-dlp');
ok('Playwright pro Python', !!(py && roda('python', ['-c', 'import playwright'])), 'python -m pip install playwright && python -m playwright install chromium');
ok('npx (HyperFrames roda por ele)', !!roda('npx', ['--version']), 'vem com o Node');

fs.mkdirSync(PROJETOS, { recursive: true });
ok(`Pasta de trabalho ${TRABALHO}`, fs.existsSync(PROJETOS));

const env = lerEnv();
const temArquivo = fs.existsSync(ARQUIVO_ENV);
const grupos = {
  'Voz clonada (ElevenLabs)': ['ELEVENLABS_API_KEY', 'ELEVENLABS_VOICE_ID'],
  'Entrega (Drive, grupo, Hub)': ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'GOOGLE_REFRESH_TOKEN', 'EVOLUTION_API_URL', 'EVOLUTION_API_KEY', 'DIRECTUS_URL', 'DIRECTUS_TOKEN'],
  'Postar no Instagram': ['DIRECTUS_URL', 'DIRECTUS_TOKEN'],
};
linhas.push('', `Chaves (arquivo ${ARQUIVO_ENV}${temArquivo ? '' : ', ainda não existe'}):`);
for (const [nome, chaves] of Object.entries(grupos)) {
  const faltam = chaves.filter((k) => !env[k]);
  ok(nome, !faltam.length, `faltam ${faltam.join(', ')}`);
}

linhas.push('', 'Fora daqui (o Claude confere na conversa): conector do HeyGen ligado com a conta da Filara.');
console.log(linhas.join('\n'));
console.log(faltou ? '\nAinda falta coisa. Veja as linhas FALTA.' : '\nTudo pronto.');
