#!/usr/bin/env node
// Monta o "modelo 1B" (rosto em tela cheia) num projeto do Painel de Vídeo. Aprovado pelo Tiesco em 30/11/2026
// no Reels "O Claude virou fábrica de aplicativo" (painel-video/projetos/2026-11-30-claude-instalar-app/).
//
// Uso (da pasta de trabalho, com o painel PARADO, porque troca o video.mp4):
//   node "${CLAUDE_PLUGIN_ROOT}/skills/conteudo-filara/capitulos/reels-clone-tiesco/scripts/montar-modelo-1b.mjs" <projeto> <segmentos.json>
// Antes: `painel.mjs init` feito e legendas corrigidas pelo glossário. Formato do JSON:
//   ${CLAUDE_PLUGIN_ROOT}/skills/conteudo-filara/capitulos/reels-clone-tiesco/assets/segmentos-exemplo-1b-claude-app.json
//
// O que faz (tudo pelo painel.mjs, então aparece como "Claude" no histórico):
//  1. Rosto em tela cheia (moldura cheio); legenda branca com contorno preto, 78 px, y 0.84.
//  2. Título de 2 linhas no topo em cada trecho: linha 1 em caixa branca (texto #141414), linha 2 em faixa lilás
//     #8b5cf6 (texto branco). Gancho maior (66/76 px), demais 58/64 px.
//  3. Telas do app como "adesivo" no peito: pip x .5, y .62, w .66, sem zoom.
//  4. Final com respiro: estica o vídeo 6 s com o último quadro; o rosto fica ~0,4 s parado depois da fala,
//     o cartão final (fundo preto, "Comenta / aqui embaixo / ↓") entra dissolvendo em 0,8 s, fica uns 4 s e
//     escurece até o preto nos últimos ~1,6 s.
//  5. Música de fundo do começo ao fim a 1,5% do volume, sumindo nos últimos 4 s. Sem efeito sonoro no fim.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [proj, segFile] = process.argv.slice(2);
if (!proj || !segFile) { console.error('uso: montar-modelo-1b.mjs <projeto> <segmentos.json>'); process.exit(1); }
const S = JSON.parse(fs.readFileSync(segFile, 'utf8'));
import { PROJETOS, PAINEL } from '../../../../../ferramentas/config.mjs';
const pdir = path.join(PROJETOS, proj);
const run = (...a) => { const r = spawnSync('node', [path.join(PAINEL, 'painel.mjs'), ...a, '--p', proj], { encoding: 'utf8' }); if (r.status !== 0) { console.error(r.stderr || r.stdout); process.exit(1); } return r.stdout; };
const ff = (...a) => { const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...a], { encoding: 'utf8' }); if (r.status !== 0) { console.error(r.stderr); process.exit(1); } };
const dur = (f) => +spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f], { encoding: 'utf8' }).stdout.trim();
const novoId = (out) => (/id (\w+)/.exec(out) || [])[1];

// --- Final com respiro: estica o vídeo base ---
const FOLGA = 6, PAUSA_ROSTO = 0.42, FADE_CARTAO = 0.8, FADE_PRETO = 1.3;
const original = path.join(pdir, 'media', 'video-sem-folga.mp4');
if (!fs.existsSync(original)) { fs.mkdirSync(path.dirname(original), { recursive: true }); fs.copyFileSync(path.join(pdir, 'video.mp4'), original); }
ff('-i', original, '-vf', `tpad=stop_mode=clone:stop_duration=${FOLGA}`, '-af', `apad=pad_dur=${FOLGA}`, '-c:v', 'libx264', '-crf', '16', '-preset', 'fast', '-c:a', 'aac', '-b:a', '192k', path.join(pdir, 'video.mp4'));
for (const f of ['proxy.webm', 'peaks.json']) fs.rmSync(path.join(pdir, f), { force: true });
const total = +dur(path.join(pdir, 'video.mp4')).toFixed(2);
const pj = path.join(pdir, 'project.json'); const p = JSON.parse(fs.readFileSync(pj, 'utf8')); p.duration = total; fs.writeFileSync(pj, JSON.stringify(p, null, 2));
const fimFala = S.fimFala ?? dur(original);
const iniCartao = +(fimFala + PAUSA_ROSTO).toFixed(2);
console.log(`vídeo esticado: ${total} s · fala termina ${fimFala} s · cartão em ${iniCartao} s`);

// --- Estilo geral ---
run('moldura', 'cheio');
run('estilo', '--tamanho', '78', '--y', '0.84', '--cor', '#ffffff', '--contorno', '1', '--caixa', '0');

// --- Títulos ---
for (const t of S.titulos) {
  const fim = t.fim === 'final' ? +(iniCartao + FADE_CARTAO).toFixed(2) : t.fim;
  const [s1, s2, y2] = t.gancho ? ['66', '76', '0.12'] : ['58', '64', '0.105'];
  run('texto', String(t.ini), String(fim), t.l1, '--y', '0.05', '--tamanho', s1, '--cor', '#141414', '--fundo', '#ffffff');
  run('texto', String(t.ini), String(fim), t.l2, '--y', y2, '--tamanho', s2, '--cor', '#ffffff', '--fundo', '#8b5cf6');
  console.log(`título ${t.ini}-${fim}  ${t.l1} / ${t.l2}`);
}

// --- Telas (adesivo no peito) ---
for (const s of S.telas) {
  const id = novoId(run('broll', String(s.ini), String(s.fim), path.join(pdir, s.tela), '--modo', 'pip'));
  if (id) run('editar', id, 'x=0.5', 'y=0.62', 'w=0.66', 'zoom=none');
  console.log(`tela ${s.ini}-${s.fim}  ${s.tela}`);
}

// --- Cartão final + escurecer ---
const idC = novoId(run('broll', String(iniCartao), String(total), path.join(pdir, S.cartaoFinal), '--modo', 'full'));
if (idC) run('editar', idC, `fadeIn=${FADE_CARTAO}`, 'zoom=none');
const preto = path.join(pdir, 'telas', 'preto.png');
if (!fs.existsSync(preto)) ff('-f', 'lavfi', '-i', 'color=black:s=1080x1920', '-frames:v', '1', preto);
const idP = novoId(run('broll', String(+(total - 1.58).toFixed(2)), String(total), preto, '--modo', 'full'));
if (idP) run('editar', idP, `fadeIn=${FADE_PRETO}`, 'zoom=none');

// --- Música bem baixinha ---
// Padrão: a faixa aprovada que fica na skill. "musica": "nenhuma" no JSON pula.
const musicaPadrao = path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..', 'assets', 'som', 'musica-fundo-tech-leve.mp3');
const musica = S.musica === 'nenhuma' ? null : S.musica ? path.resolve(pdir, S.musica) : decodeURIComponent(musicaPadrao);
if (musica) {
  run('audio', '0', String(total), musica, '--volume', '0.015', '--tipo', 'music');
  const idM = run('listar').split('ÁUDIO:')[1]?.match(/\[(\w+)\]/g)?.pop()?.slice(1, -1);
  if (idM) run('editar', idM, 'fadeOut=4');
}
console.log('pronto. Suba o painel: node "' + path.join(PAINEL, 'server.mjs') + '" projetos/' + proj);
