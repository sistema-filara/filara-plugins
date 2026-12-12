import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'verificar.mjs');

test('verificar não fala de chave nem cria ~/.filara', () => {
  const casa = fs.mkdtempSync(path.join(os.tmpdir(), 'casa-'));
  const env = { ...process.env, HOME: casa, USERPROFILE: casa, FILARA_CONTEUDO: path.join(casa, 'Filara Conteudo') };
  delete env.FILARA_ENV;
  const r = spawnSync(process.execPath, [SCRIPT], { env, encoding: 'utf8' });
  const saida = (r.stdout + r.stderr).toLowerCase();
  assert.doesNotMatch(saida, /chave/);
  assert.doesNotMatch(saida, /elevenlabs/);
  assert.doesNotMatch(saida, /conteudo\.env/);
  assert.equal(fs.existsSync(path.join(casa, '.filara')), false);
  assert.ok(fs.existsSync(path.join(casa, 'Filara Conteudo', 'projetos')));
  assert.match(saida, /conector do sistema filara/);
});
