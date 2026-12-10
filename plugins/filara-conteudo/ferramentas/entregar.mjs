// Entrega de peça de conteúdo: Drive, grupo "Gestão de Mídia" (pela Amélia) e Hub de Marketing.
//   node "${CLAUDE_PLUGIN_ROOT}/ferramentas/entregar.mjs" entrega.json              -> simula, não grava nem envia
//   node "${CLAUDE_PLUGIN_ROOT}/ferramentas/entregar.mjs" entrega.json --executar   -> faz de verdade
//
// entrega.json:
// { "pasta": "2026-12-04 Cortes X",                     nome da pasta dentro de "7. Conteúdo Instagram - Tiesco"
//   "arquivos": [{ "caminho": "a.mp4",
//                  "grupo": "legenda da mensagem",       omitir = só Drive. {pasta} vira o link
//                  "hub": { "titulo": "...", "formato": "reels", "conta": "tiescoscherer",
//                           "campanha_id": 4 } }] }       omitir = não registra
// O que já foi feito fica em <entrega.json>.log e não se repete.
import { readFileSync, appendFileSync, existsSync } from 'node:fs';
import { dirname, join, basename, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const GRUPO = '120363420375165506@g.us';
const DRIVE_RAIZ = '1kX8WGPVo3jOUvenIk66dmhn8O2V3pbo-';
const API = 'https://www.googleapis.com/drive/v3/files';
const TIPOS = { '.mp4': ['video', 'video/mp4'], '.jpg': ['image', 'image/jpeg'], '.png': ['image', 'image/png'], '.txt': [null, 'text/plain'] };

import { exigir } from "./config.mjs";
const ENV = exigir("GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_REFRESH_TOKEN", "DIRECTUS_URL", "DIRECTUS_TOKEN", "EVOLUTION_API_URL", "EVOLUTION_API_KEY");
const ambiente = (nome) => ENV[nome];

const config = resolve(process.argv[2]);
const executar = process.argv.includes('--executar');
const cfg = JSON.parse(readFileSync(config, 'utf8'));
const log = config + '.log';
const feito = existsSync(log) ? readFileSync(log, 'utf8') : '';
const anota = (l) => { console.log(l); appendFileSync(log, l + '\n'); };
const arquivos = cfg.arquivos.map((a) => ({ ...a, caminho: resolve(dirname(config), a.caminho) }));
for (const a of arquivos) {
  if (!existsSync(a.caminho)) throw new Error(`Arquivo não existe: ${a.caminho}`);
  const tipo = TIPOS[extname(a.caminho).toLowerCase()];
  if (!tipo) throw new Error(`Tipo não suportado: ${a.caminho}`);
  [a.midia, a.mime] = tipo;
}

const oauth = await (await fetch('https://oauth2.googleapis.com/token', {
  method: 'POST',
  body: new URLSearchParams({ client_id: ambiente('GOOGLE_CLIENT_ID'), client_secret: ambiente('GOOGLE_CLIENT_SECRET'), refresh_token: ambiente('GOOGLE_REFRESH_TOKEN'), grant_type: 'refresh_token' }),
})).json();
if (!oauth.access_token) throw new Error('Google recusou o token');
const H = { Authorization: `Bearer ${oauth.access_token}` };

async function acha(pai, nome) {
  const q = new URLSearchParams({ q: `'${pai}' in parents and name='${nome.replace(/'/g, "\\'")}' and trashed=false`, fields: 'files(id,webViewLink)', supportsAllDrives: 'true', includeItemsFromAllDrives: 'true' });
  const j = await (await fetch(`${API}?${q}`, { headers: H })).json();
  if (j.error) throw new Error('Drive: ' + j.error.message);
  return j.files?.[0];
}

let pasta = await acha(DRIVE_RAIZ, cfg.pasta);
if (!executar) {
  console.log(`SIMULAÇÃO. Pasta "${cfg.pasta}": ${pasta ? 'já existe ' + pasta.webViewLink : 'seria criada'}`);
  for (const a of arquivos) console.log(`- ${basename(a.caminho)} | Drive${a.grupo ? ' + grupo' : ''}${a.hub ? ' + Hub' : ''}`);
  process.exit(0);
}
if (!pasta) {
  const r = await fetch(`${API}?supportsAllDrives=true&fields=id,webViewLink`, { method: 'POST', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ name: cfg.pasta, parents: [DRIVE_RAIZ], mimeType: 'application/vnd.google-apps.folder' }) });
  if (!r.ok) throw new Error('criar pasta: ' + await r.text());
  pasta = await r.json();
}

for (const a of arquivos) {
  const nome = basename(a.caminho);
  const buf = readFileSync(a.caminho);
  let f = await acha(pasta.id, nome);
  if (!f) {
    const i = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&supportsAllDrives=true&fields=id,size,webViewLink', { method: 'POST', headers: { ...H, 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': a.mime, 'X-Upload-Content-Length': String(buf.length) }, body: JSON.stringify({ name: nome, parents: [pasta.id] }) });
    if (!i.ok) throw new Error('upload: ' + await i.text());
    f = await (await fetch(i.headers.get('location'), { method: 'PUT', headers: { 'Content-Type': a.mime }, body: buf })).json();
    if (Number(f.size) !== buf.length) throw new Error(`upload incompleto de ${nome}`);
  }
  console.log(`Drive ${nome}: ${f.webViewLink}`);

  if (a.grupo && !feito.includes(`grupo|${nome}|`)) {
    if (!a.midia) throw new Error(`${nome} não vai como mídia`);
    const r = await fetch(`${ambiente('EVOLUTION_API_URL').replace(/\/$/, '')}/message/sendMedia/amelia_v3`, { method: 'POST', headers: { apikey: ambiente('EVOLUTION_API_KEY'), 'Content-Type': 'application/json' }, body: JSON.stringify({ number: GRUPO, mediatype: a.midia, mimetype: a.mime, fileName: nome, media: buf.toString('base64'), caption: a.grupo.replace('{pasta}', pasta.webViewLink) }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(`grupo ${nome}: ${r.status} ${JSON.stringify(j).slice(0, 200)}`);
    anota(`grupo|${nome}|${r.status} ${j.status ?? ''} ${j.key?.id ?? ''} ${new Date().toISOString()}`);
    await new Promise((s) => setTimeout(s, 4000));
  }

  if (a.hub && !feito.includes(`hub|${nome}|`)) {
    const r = await fetch(`${ambiente('DIRECTUS_URL').replace(/\/$/, '')}/items/sf_posts_planejamento`, { method: 'POST', headers: { Authorization: `Bearer ${ambiente('DIRECTUS_TOKEN')}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ conta: 'tiescoscherer', formato: 'reels', rede: 'instagram', criador: 'Tiesco', status_producao: 'review', data_prevista: null, ...a.hub, observacoes: `${a.hub.observacoes ?? 'Aguardando aprovação, não publicar.'} Drive: ${f.webViewLink}` }) });
    const j = await r.json();
    if (!r.ok) throw new Error(`Hub ${nome}: ${r.status} ${JSON.stringify(j).slice(0, 300)}`);
    anota(`hub|${nome}|${j.data.id}`);
  }
}
console.log(`Pasta: ${pasta.webViewLink}`);
if (arquivos.some((a) => a.grupo)) console.log('Confirme a chegada em sf_mensagens_grupo. PENDING sozinho não é entrega; não reenvie sem avisar.');
