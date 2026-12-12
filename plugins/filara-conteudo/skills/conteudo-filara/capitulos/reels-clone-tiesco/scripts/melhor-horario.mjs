// Descobre o melhor horário de postar no @tiescoscherer: seguidores online por hora + desempenho dos posts por hora.
import fs from 'node:fs';
import { exigir } from '../../../../../ferramentas/config.mjs';
const [slug = 'tiescoscherer'] = process.argv.slice(2);
const env = exigir('DIRECTUS_URL', 'DIRECTUS_TOKEN');
const D = env.DIRECTUS_URL, H = { Authorization: `Bearer ${env.DIRECTUS_TOKEN}` }, G = 'https://graph.facebook.com/v19.0';
const c = (await (await fetch(`${D}/items/sf_instagram_contas?filter[slug][_eq]=${slug}&limit=1`, { headers: H })).json()).data[0];
const tok = c.page_token, ig = c.ig_account_id;
const on = await (await fetch(`${G}/${ig}/insights?metric=online_followers&period=lifetime&access_token=${tok}`)).json();
if (on.data?.[0]?.values?.length) {
  const v = on.data[0].values.at(-1).value; // horas em UTC? (Meta usa fuso do Pacífico)
  console.log('online_followers (por hora, fuso da Meta = Pacífico):', JSON.stringify(v));
} else console.log('online_followers indisponível:', JSON.stringify(on.error?.message || on).slice(0, 200));
const md = await (await fetch(`${G}/${ig}/media?fields=timestamp,media_type,like_count,comments_count&limit=60&access_token=${tok}`)).json();
const por = {};
for (const m of md.data || []) {
  const d = new Date(m.timestamp); const hBR = (d.getUTCHours() + 21) % 24; const dia = ['dom','seg','ter','qua','qui','sex','sab'][new Date(d.getTime() - 3 * 3600e3).getUTCDay()];
  const k = String(hBR).padStart(2, '0') + 'h'; (por[k] ||= []).push((m.like_count || 0) + 3 * (m.comments_count || 0));
  console.log(m.timestamp, dia, k, m.media_type, 'curtidas', m.like_count, 'coment', m.comments_count);
}
console.log('média (curtidas + 3x comentários) por hora BRT:', Object.entries(por).sort().map(([k, a]) => `${k}:${(a.reduce((x, y) => x + y, 0) / a.length).toFixed(1)} (${a.length})`).join('  '));
