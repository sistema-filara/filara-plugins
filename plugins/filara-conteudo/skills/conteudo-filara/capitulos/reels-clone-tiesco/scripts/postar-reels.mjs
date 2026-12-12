// Posta um Reels no @tiescoscherer pelo mesmo caminho do Hub de Marketing:
// upload na pasta pública "ig-publish-publico" do Directus + Graph API (conta de sf_instagram_contas).
// Uso: node postar-reels.mjs <video.mp4> <legenda.txt> <slug> [--teste] [--hora=ISO] [--colab=a,b] [--hub=id] [--ensaio] [--story]
// --teste = Reels de teste (trial): aparece só pra quem não segue. Promover pros seguidores é manual, no app.
// --hora = espera até o horário (ISO com -03:00); se passar mais de 1h, não publica. Usado por tarefa agendada.
// --colab = convites de colaboração. --hub = marca o item de sf_posts_planejamento como publicado.
// --ensaio = sobe e processa o vídeo no Instagram, mas NÃO publica (ignora --hora).
// --capa=arquivo.jpg = imagem de capa do Reels (1080x1920; o feed mostra o corte central 3:4). Só na criação, depois não dá pra trocar pela API.
// --story = publica como story (jpg ou mp4). A legenda não vai (passe "-"). Enquete, caixinha, link e música não vão pela API.
// Nunca imprime token.
import fs from 'node:fs';
import path from 'node:path';

const teste = process.argv.includes('--teste');
const ensaio = process.argv.includes('--ensaio');
const story = process.argv.includes('--story');
if (story && (teste || process.argv.some((a) => a.startsWith('--colab=')))) throw new Error('story não aceita --teste nem --colab');
const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const capaFile = arg('capa');
const hora = arg('hora'), colab = arg('colab')?.split(','), hubId = arg('hub');
import { exigir } from '../../../../../ferramentas/config.mjs';
const [video, legendaFile, slug] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const env = exigir('DIRECTUS_URL', 'DIRECTUS_TOKEN');
const D = env.DIRECTUS_URL, DT = env.DIRECTUS_TOKEN, G = 'https://graph.facebook.com/v19.0';
const H = { Authorization: `Bearer ${DT}` };
const caption = story ? '' : fs.readFileSync(legendaFile, 'utf8').trim();
const imagem = /\.jpe?g$/i.test(video);
if (imagem && !story) throw new Error('imagem só com --story');
const limpa = (s) => String(s).split(DT).join('***');

const conta = (await (await fetch(`${D}/items/sf_instagram_contas?filter[slug][_eq]=${encodeURIComponent(slug)}&filter[ativo][_eq]=true&limit=1`, { headers: H })).json()).data?.[0];
if (!conta) throw new Error('conta não encontrada: ' + slug);
const tok = conta.page_token, ig = conta.ig_account_id;
const sem = (s) => limpa(String(s).split(tok).join('***'));
console.log('conta:', conta.slug, conta.username || '', '| ig id ok:', !!ig);

const prof = await (await fetch(`${G}/${ig}?fields=username&access_token=${tok}`)).json();
console.log('perfil:', prof.username || sem(JSON.stringify(prof.error || prof)));

if (hora && !ensaio) {
  const alvo = Date.parse(hora); if (Number.isNaN(alvo)) throw new Error('hora inválida');
  console.log('programado para', new Date(alvo).toLocaleString('pt-BR'));
  while (Date.now() < alvo) await new Promise((r) => setTimeout(r, Math.min(30000, alvo - Date.now())));
  if (Date.now() - alvo > 3600e3) throw new Error('passou mais de 1h do horário (computador dormiu?). Nada publicado.');
}
const recentes = (await (await fetch(`${G}/${ig}/media?fields=caption,permalink&limit=10&access_token=${tok}`)).json()).data || [];
const igual = !story && recentes.find((x) => (x.caption || '').slice(0, 80) === caption.slice(0, 80));
if (igual && !ensaio) throw new Error('já existe post com essa legenda: ' + igual.permalink);

const folder = (await (await fetch(`${D}/folders?filter[name][_eq]=ig-publish-publico&fields=id`, { headers: H })).json()).data?.[0]?.id;
if (!folder) throw new Error('pasta ig-publish-publico não existe');
const form = new FormData();
form.append('folder', folder);
form.append('file', new Blob([fs.readFileSync(video)], { type: imagem ? 'image/jpeg' : 'video/mp4' }), path.basename(video));
const up = await fetch(`${D}/files`, { method: 'POST', headers: H, body: form });
const upj = await up.json();
if (!up.ok) throw new Error('upload: ' + sem(JSON.stringify(upj)));
const url = `${D}/assets/${upj.data.id}`;
let capaUrl = null;
if (capaFile && !story) {
  const f2 = new FormData(); f2.append('folder', folder);
  f2.append('file', new Blob([fs.readFileSync(capaFile)], { type: 'image/jpeg' }), path.basename(capaFile));
  const u2 = await fetch(`${D}/files`, { method: 'POST', headers: H, body: f2 }); const j2 = await u2.json();
  if (!u2.ok) throw new Error('upload capa: ' + sem(JSON.stringify(j2)));
  capaUrl = `${D}/assets/${j2.data.id}`; console.log('capa ok');
}
const head = await fetch(url, { method: 'HEAD' });
console.log('upload ok, público:', head.status, head.headers.get('content-type'));

const c = await fetch(`${G}/${ig}/media`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(story ? { media_type: 'STORIES', [imagem ? 'image_url' : 'video_url']: url, access_token: tok } : { media_type: 'REELS', video_url: url, caption, ...(capaUrl ? { cover_url: capaUrl } : {}), ...(colab ? { collaborators: colab } : {}), ...(teste ? { trial_params: { graduation_strategy: 'MANUAL' } } : { share_to_feed: true }), access_token: tok }) });
const cj = await c.json();
if (!c.ok) throw new Error('container: ' + sem(JSON.stringify(cj)));
const id = cj.id; console.log('container criado', teste ? '(Reels de teste)' : '');

for (let i = 0; i < 60; i++) {
  const s = await (await fetch(`${G}/${id}?fields=status_code,status&access_token=${tok}`)).json();
  if (s.status_code === 'FINISHED') { console.log('processado'); break; }
  if (s.status_code === 'ERROR') throw new Error('processamento: ' + sem(JSON.stringify(s)));
  if (i === 59) throw new Error('timeout processando');
  await new Promise((r) => setTimeout(r, 5000));
}
if (ensaio) { console.log('ENSAIO: aceito pelo Instagram, nada publicado'); process.exit(0); }
const p = await fetch(`${G}/${ig}/media_publish`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ creation_id: id, access_token: tok }) });
const pj = await p.json();
if (!p.ok || !pj.id) throw new Error('publish: ' + sem(JSON.stringify(pj)));
const v = await (await fetch(`${G}/${pj.id}?fields=id,permalink,media_type,timestamp&access_token=${tok}`)).json();
console.log('PUBLICADO:', v.permalink, v.media_type, v.timestamp);
if (hubId) {
  const h = await fetch(`${D}/items/sf_posts_planejamento/${hubId}`, { method: 'PATCH', headers: { ...H, 'Content-Type': 'application/json' }, body: JSON.stringify({ status_producao: 'publicado' }) });
  console.log('Hub', hubId, h.ok ? 'publicado' : 'não atualizou: ' + h.status);
}
