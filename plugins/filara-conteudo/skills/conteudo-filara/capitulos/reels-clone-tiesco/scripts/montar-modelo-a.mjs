#!/usr/bin/env node
// Monta o "modelo A" (molde da referência, claro) num projeto do Painel de Vídeo.
// Uso (da pasta de trabalho):
//   node "${CLAUDE_PLUGIN_ROOT}/skills/conteudo-filara/capitulos/reels-clone-tiesco/scripts/montar-modelo-a.mjs" <projeto> <segmentos.json>
// segmentos.json = [{ "ini": 0, "fim": 1.76, "tela": "telas/t1.png", "linha1": "O Claude", "linha2": "invadiu o Google Meet", "estilo": "pilula" }, ...]
//   tela: caminho relativo à pasta do projeto (PNG 1944x1120 gerado de assets/telas-modelo.html)
//   estilo: pilula | sublinhado  (alternar entre os segmentos)
// Faz: moldura cartão creme, legenda preta em y 0.535, e para cada segmento um B-roll pip (x .5, y .355, w .88) + título de capítulo lilás.
// Tudo via painel.mjs, então cada mudança aparece no histórico do painel como "Claude".
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const [proj, segFile] = process.argv.slice(2);
if (!proj || !segFile) { console.error('uso: montar-modelo-a.mjs <projeto> <segmentos.json>'); process.exit(1); }
const segs = JSON.parse(fs.readFileSync(segFile, 'utf8'));
import { PROJETOS, PAINEL } from '../../../../../ferramentas/config.mjs';
const pdir = path.join(PROJETOS, proj);
const run = (...a) => { const r = spawnSync('node', [path.join(PAINEL, 'painel.mjs'), ...a, '--p', proj], { encoding: 'utf8' }); if (r.status !== 0) { console.error(r.stderr); process.exit(1); } return r.stdout; };

run('moldura', 'cartao');
run('estilo', '--tamanho', '72', '--y', '0.535', '--cor', '#141414', '--contorno', '0', '--caixa', '0');
for (const s of segs) {
  const out = run('broll', String(s.ini), String(s.fim), path.join(pdir, s.tela), '--modo', 'pip');
  const id = (/id (\w+)/.exec(out) || [])[1];
  if (id) run('editar', id, 'x=0.5', 'y=0.355', 'w=0.88', 'zoom=none');
  run('motion', 'capitulo', String(s.ini), String(s.fim), `linha1=${s.linha1}`, `linha2=${s.linha2}`, `estilo=${s.estilo || 'pilula'}`,
    'cor=#8b5cf6', 'corTexto=#141414', 'tamanho=66', 'fonte=Inter', 'x=0.5', 'y=0.1');
  console.log(`ok ${s.ini}-${s.fim}  ${s.linha1} / ${s.linha2}`);
}
