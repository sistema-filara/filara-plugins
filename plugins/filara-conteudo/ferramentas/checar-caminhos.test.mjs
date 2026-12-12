import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checarCaminhos } from './checar-caminhos.mjs';

function plugin() {
  const raiz = fs.mkdtempSync(path.join(os.tmpdir(), 'plug-'));
  fs.mkdirSync(path.join(raiz, 'x'));
  fs.writeFileSync(path.join(raiz, 'x', 'existe.mjs'), '');
  return raiz;
}

test('acusa só o caminho que não existe, com a linha', () => {
  const raiz = plugin();
  fs.writeFileSync(path.join(raiz, 'a.md'), 'linha 1\nrode "${CLAUDE_PLUGIN_ROOT}/x/existe.mjs"\nrode "${CLAUDE_PLUGIN_ROOT}/x/nao.mjs" já\n');
  const { quebrados } = checarCaminhos(raiz);
  assert.deepEqual(quebrados, [{ arquivo: 'a.md', linha: 3, caminho: 'x/nao.mjs' }]);
});

test('caminho dentro de bloco de código também conta', () => {
  const raiz = plugin();
  fs.writeFileSync(path.join(raiz, 'b.md'), '```\nnode ${CLAUDE_PLUGIN_ROOT}/x/sumiu.py arg\n```\n');
  assert.deepEqual(checarCaminhos(raiz).quebrados.map((q) => q.caminho), ['x/sumiu.py']);
});

test('varre scripts além de markdown', () => {
  const raiz = plugin();
  fs.writeFileSync(path.join(raiz, 'c.ps1'), '& node "$env:CLAUDE_PLUGIN_ROOT/x/a.mjs"\nnode "${CLAUDE_PLUGIN_ROOT}/x/b.mjs"\n');
  assert.deepEqual(checarCaminhos(raiz).quebrados.map((q) => q.caminho), ['x/b.mjs']);
});

test('pasta referenciada com barra final vale se existir', () => {
  const raiz = plugin();
  fs.writeFileSync(path.join(raiz, 'd.md'), 'veja ${CLAUDE_PLUGIN_ROOT}/x/ e ${CLAUDE_PLUGIN_ROOT}/y/\n');
  assert.deepEqual(checarCaminhos(raiz).quebrados.map((q) => q.caminho), ['y/']);
});
