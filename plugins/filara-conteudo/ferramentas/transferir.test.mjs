import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { baixar, enviar } from './transferir.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'transf-'));

function servidor(trata) {
  return new Promise((ok) => {
    const s = http.createServer(trata);
    s.listen(0, '127.0.0.1', () => ok({ s, url: `http://127.0.0.1:${s.address().port}/x` }));
  });
}

test('baixar grava o arquivo inteiro', async () => {
  const { s, url } = await servidor((q, r) => r.end(Buffer.alloc(1048576, 7)));
  const destino = path.join(tmp(), 'a.bin');
  try {
    const res = await baixar(url, destino);
    assert.equal(fs.statSync(destino).size, 1048576);
    assert.equal(res.bytes, 1048576);
  } finally { s.close(); }
});

test('baixar com 410 não deixa arquivo', async () => {
  const { s, url } = await servidor((q, r) => { r.statusCode = 410; r.end('vencido'); });
  const pasta = tmp();
  const destino = path.join(pasta, 'a.bin');
  try {
    await assert.rejects(baixar(url, destino), (e) => e.codigo === 'link_vencido');
    assert.equal(fs.existsSync(destino), false);
    assert.deepEqual(fs.readdirSync(pasta), []);
  } finally { s.close(); }
});

test('enviar faz PUT com Content-Type e Content-Length', async () => {
  let visto;
  const { s, url } = await servidor((q, r) => {
    let n = 0;
    q.on('data', (c) => (n += c.length));
    q.on('end', () => { visto = { metodo: q.method, tipo: q.headers['content-type'], len: q.headers['content-length'], n }; r.end('ok'); });
  });
  const arq = path.join(tmp(), 'v.mp4');
  fs.writeFileSync(arq, Buffer.alloc(5000, 1));
  try {
    const res = await enviar(arq, url, 'video/mp4');
    assert.equal(visto.metodo, 'PUT');
    assert.equal(visto.tipo, 'video/mp4');
    assert.equal(visto.len, '5000');
    assert.equal(visto.n, 5000);
    assert.equal(res.bytes, 5000);
  } finally { s.close(); }
});

test('enviar 300 MB sem carregar na memória', async () => {
  let n = 0;
  const { s, url } = await servidor((q, r) => { q.on('data', (c) => (n += c.length)); q.on('end', () => r.end('ok')); });
  const arq = path.join(tmp(), 'grande.mp4');
  fs.writeFileSync(arq, '');
  fs.truncateSync(arq, 300 * 1024 * 1024);
  const antes = process.memoryUsage().rss;
  let pico = antes;
  const t = setInterval(() => { pico = Math.max(pico, process.memoryUsage().rss); }, 20);
  try {
    await enviar(arq, url, 'video/mp4');
    assert.equal(n, 300 * 1024 * 1024);
    assert.ok(pico - antes < 100 * 1024 * 1024, `memória subiu ${(pico - antes) >> 20} MB`);
  } finally { clearInterval(t); s.close(); fs.rmSync(arq); }
});

test('CLI sai com 3 em link vencido', async () => {
  const { s, url } = await servidor((q, r) => { r.statusCode = 403; r.end(); });
  try {
    // spawn assíncrono: o servidor de teste roda neste processo, spawnSync travaria.
    const r = await new Promise((ok) => {
      const p = spawn(process.execPath, [path.join(AQUI, 'transferir.mjs'), 'baixar', url, path.join(tmp(), 'a.bin')]);
      p.on('close', (code) => ok(code));
    });
    assert.equal(r, 3);
  } finally { s.close(); }
});


test('enviar com link vencido (403 antes de ler o corpo) avisa link_vencido', async () => {
  const { s, url } = await servidor((q, r) => { r.statusCode = 403; r.end('vencido'); });
  const arq = path.join(tmp(), 'v.mp4');
  fs.writeFileSync(arq, '');
  fs.truncateSync(arq, 20 * 1024 * 1024);
  try {
    await assert.rejects(enviar(arq, url, 'video/mp4'), (e) => e.codigo === 'link_vencido');
  } finally { s.close(); }
});
