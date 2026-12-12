import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'voz-frases.mjs');
// Sem chave nenhuma: HOME vazio e nenhuma ELEVENLABS_* no ambiente.
const ENV = Object.fromEntries(Object.entries(process.env).filter(([k]) => !k.startsWith('ELEVENLABS')));
function preparar() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'voz-'));
  fs.writeFileSync(path.join(d, 'falas.txt'), 'Primeiro parágrafo, curto.\n\nSegundo parágrafo aqui.\n\nTerceiro e último.\n');
  return { d, env: { ...ENV, HOME: d, USERPROFILE: d, FILARA_ENV: path.join(d, 'nao-existe.env') } };
}

test('--pedidos lista um pedido por parágrafo com contexto, sem chave', () => {
  const { d, env } = preparar();
  const r = spawnSync(process.execPath, [SCRIPT, path.join(d, 'falas.txt'), path.join(d, 'n.mp3'), '--pedidos'], { env, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  const p = JSON.parse(r.stdout);
  assert.equal(p.length, 3);
  assert.deepEqual(p[0], { arquivo: path.join(d, 'n-frases', '00.mp3'), texto: 'Primeiro parágrafo, curto.', antes: '', depois: 'Segundo parágrafo aqui.', gancho: true });
  assert.equal(p[2].antes, 'Primeiro parágrafo, curto. Segundo parágrafo aqui.');
  assert.equal(p[2].depois, '');
  assert.equal(p[1].gancho, false);
});

test('monta a narração a partir dos mp3 baixados, sem chave', () => {
  const { d, env } = preparar();
  const pasta = path.join(d, 'n-frases');
  fs.mkdirSync(pasta);
  for (const i of ['00', '01', '02']) {
    const g = spawnSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=frequency=300:duration=1', '-ar', '44100', path.join(pasta, `${i}.mp3`)]);
    assert.equal(g.status, 0);
  }
  const r = spawnSync(process.execPath, [SCRIPT, path.join(d, 'falas.txt'), path.join(d, 'n.mp3')], { env, encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^ok: .*3 frases em 3 parágrafos/m);
  assert.ok(fs.statSync(path.join(d, 'n.mp3')).size > 10000);
});

test('sem mp3 baixado e sem chave, explica o caminho pelo conector', () => {
  const { d, env } = preparar();
  const r = spawnSync(process.execPath, [SCRIPT, path.join(d, 'falas.txt'), path.join(d, 'n.mp3')], { env, encoding: 'utf8' });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /--pedidos/);
  assert.match(r.stderr, /gerar_voz/);
});
