// Baixa e envia arquivos por link temporário do conector do sistema Filara. Não usa chave nenhuma.
//   node "${CLAUDE_PLUGIN_ROOT}/ferramentas/transferir.mjs" baixar <url> <destino>
//   node "${CLAUDE_PLUGIN_ROOT}/ferramentas/transferir.mjs" enviar <arquivo> <url> <mime>
// Saída: 0 ok · 3 link vencido (peça outro ao conector) · 1 outro erro.
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath } from 'node:url';

function falha(status, onde) {
  const e = new Error(status === 403 || status === 410
    ? 'O link venceu. Peça outro ao conector do sistema Filara.'
    : `${onde} recusou (HTTP ${status}).`);
  e.codigo = status === 403 || status === 410 ? 'link_vencido' : 'http';
  return e;
}

export async function baixar(url, destino) {
  const r = await fetch(url);
  if (!r.ok) throw falha(r.status, 'O download');
  const parcial = destino + '.parcial';
  try {
    await pipeline(Readable.fromWeb(r.body), fs.createWriteStream(parcial));
    fs.renameSync(parcial, destino);
  } catch (e) {
    fs.rmSync(parcial, { force: true });
    throw e;
  }
  return { bytes: fs.statSync(destino).size };
}

// Envio por http(s).request + pipeline: o fetch do Node carrega o arquivo inteiro na memória
// antes de mandar (medido: +346 MB num vídeo de 300 MB), o que derruba PC com vídeo de vários GB.
export async function enviar(arquivo, url, mime) {
  const bytes = fs.statSync(arquivo).size;
  const u = new URL(url);
  const req = (u.protocol === 'https:' ? https : http).request(u, {
    method: 'PUT',
    headers: { 'Content-Type': mime, 'Content-Length': bytes },
  });
  const resposta = new Promise((ok, erro) => { req.on('response', ok); req.on('error', erro); });
  // O servidor pode recusar (link vencido) antes de ler o corpo: a resposta vale mais que o erro do envio.
  const envio = pipeline(fs.createReadStream(arquivo), req).then(() => null, (e) => e);
  const r = await resposta;
  r.resume();
  if (r.statusCode < 200 || r.statusCode >= 300) { req.destroy(); throw falha(r.statusCode, 'O envio'); }
  const erro = await envio;
  if (erro) throw erro;
  return { bytes };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  const [acao, a, b, c] = process.argv.slice(2);
  try {
    const res = acao === 'baixar' ? await baixar(a, b) : acao === 'enviar' ? await enviar(a, b, c) : null;
    if (!res) { console.error('Uso: transferir.mjs baixar <url> <destino> | enviar <arquivo> <url> <mime>'); process.exit(1); }
    console.log(`ok, ${(res.bytes / 1048576).toFixed(1)} MB`);
  } catch (e) {
    console.error(e.message);
    process.exit(e.codigo === 'link_vencido' ? 3 : 1);
  }
}
