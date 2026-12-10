// Lógica compartilhada: diferenças entre versões, desfazer, trechos mantidos e legendas ASS
export const COLLS = ['cuts', 'captions', 'overlays', 'motions', 'brolls', 'audios'];
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

export function diffProjects(a, b) {
  const out = [];
  for (const c of COLLS) {
    const am = new Map((a[c] || []).map((x) => [x.id, x]));
    const bm = new Map((b[c] || []).map((x) => [x.id, x]));
    for (const [id, x] of bm) {
      if (!am.has(id)) out.push({ coll: c, id, op: 'add', before: null, after: x });
      else if (!eq(am.get(id), x)) out.push({ coll: c, id, op: 'update', before: am.get(id), after: x });
    }
    for (const [id, x] of am) if (!bm.has(id)) out.push({ coll: c, id, op: 'remove', before: x, after: null });
  }
  if (!eq(a.captionStyle, b.captionStyle)) out.push({ coll: 'captionStyle', id: 'style', op: 'update', before: a.captionStyle, after: b.captionStyle });
  if (!eq(a.moldura ?? null, b.moldura ?? null)) out.push({ coll: 'moldura', id: 'moldura', op: 'update', before: a.moldura ?? null, after: b.moldura ?? null });
  return out;
}

export function applyInverse(proj, changes) {
  const p = JSON.parse(JSON.stringify(proj));
  for (const ch of [...changes].reverse()) {
    if (ch.coll === 'captionStyle') { p.captionStyle = ch.before; continue; }
    if (ch.coll === 'moldura') { if (ch.before) p.moldura = ch.before; else delete p.moldura; continue; }
    p[ch.coll] = p[ch.coll] || [];
    if (ch.op === 'add') p[ch.coll] = p[ch.coll].filter((x) => x.id !== ch.id);
    else if (ch.op === 'remove') p[ch.coll].push(ch.before);
    else p[ch.coll] = p[ch.coll].map((x) => (x.id === ch.id ? ch.before : x));
  }
  return p;
}

const f1 = (n) => (Math.round(n * 10) / 10).toFixed(1);
const cut = (s, n = 28) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
const NOME = { captions: ['Legenda', 'a'], overlays: ['Texto', 'o'], motions: ['Motion', 'o'], brolls: ['B-roll', 'o'], audios: ['Áudio', 'o'], cuts: ['Corte', 'o'] };
const PLURAL = { captions: 'legendas', overlays: 'textos', motions: 'motions', brolls: 'B-rolls', audios: 'áudios', cuts: 'cortes' };
const nomeItem = (x) => cut(String(x.text || x.linha1 || x.titulo || x.texto || x.nome || x.prompt || (x.src ? x.src.split('/').pop() : '') || x.preset || ''));
export function labelFor(changes) {
  if (changes.length === 1) {
    const c = changes[0]; const x = c.after || c.before;
    if (c.coll === 'captionStyle') return 'Estilo das legendas alterado';
    if (c.coll === 'moldura') return c.after && c.after.tipo === 'cartao' ? 'Moldura: apresentador em cartão' : 'Moldura: vídeo em tela cheia';
    const [n] = NOME[c.coll] || [c.coll];
    if (c.coll === 'cuts') return c.op === 'add' ? `Cortou ${f1(x.start)}s a ${f1(x.end)}s` : c.op === 'remove' ? `Devolveu trecho ${f1(x.start)}s a ${f1(x.end)}s` : `Corte ajustado (${f1(x.start)}s a ${f1(x.end)}s)`;
    if (c.op === 'add') return `${n} novo: "${nomeItem(x)}"`;
    if (c.op === 'remove') return `${n} removido: "${nomeItem(x)}"`;
    const moved = c.before.start !== x.start || c.before.end !== x.end || c.before.x !== x.x || c.before.y !== x.y;
    const edited = JSON.stringify({ ...c.before, start: 0, end: 0, x: 0, y: 0 }) !== JSON.stringify({ ...x, start: 0, end: 0, x: 0, y: 0 });
    return `${n} ${edited ? 'alterado' : 'ajustado'}${edited || !moved ? `: "${nomeItem(x)}"` : ` (${f1(x.start)}s)`}`;
  }
  const SING = { captions: 'legenda', overlays: 'texto', motions: 'motion', brolls: 'B-roll', audios: 'áudio', cuts: 'corte' };
  const g = { add: [], update: [], remove: [] };
  for (const coll of Object.keys(NOME)) for (const op of ['add', 'update', 'remove']) { const k = changes.filter((c) => c.coll === coll && c.op === op).length; if (k) g[op].push(`${k} ${k === 1 ? SING[coll] : PLURAL[coll]}`); }
  const parts = [];
  if (g.add.length) parts.push('Adicionou ' + g.add.join(', '));
  if (g.update.length) parts.push('alterou ' + g.update.join(', '));
  if (g.remove.length) parts.push('removeu ' + g.remove.join(', '));
  if (changes.some((c) => c.coll === 'captionStyle')) parts.push('estilo das legendas');
  if (changes.some((c) => c.coll === 'moldura')) parts.push('moldura do vídeo');
  const t = parts.join('; '); return t ? t[0].toUpperCase() + t.slice(1) : 'Alteração';
}

// Trechos do vídeo que permanecem depois dos cortes: [[ini, fim], ...]
export function keptSegments(p) {
  const cuts = [...(p.cuts || [])].sort((a, b) => a.start - b.start);
  const out = []; let cur = 0;
  for (const c of cuts) { if (c.start > cur) out.push([cur, c.start]); cur = Math.max(cur, c.end); }
  if (cur < p.duration) out.push([cur, p.duration]);
  return out.filter((s) => s[1] - s[0] > 0.04).map((s) => [+s[0].toFixed(3), +s[1].toFixed(3)]);
}

// tempo do vídeo original -> tempo do vídeo final (depois dos cortes)
export function mapper(p) {
  const segs = keptSegments(p);
  return (t) => { let acc = 0; for (const [a, b] of segs) { if (t >= b) { acc += b - a; continue; } if (t > a) acc += t - a; break; } return acc; };
}
export function normalize(p) {
  for (const c of COLLS) p[c] = p[c] || [];
  p.captionStyle = { size: 64, y: 0.72, color: '#ffffff', box: false, upper: false, font: 'Inter', anim: 'pop', ...(p.captionStyle || {}) };
  return p;
}

// ---- ASS (legendas e textos queimados no vídeo exportado) ----
const assTime = (t) => { t = Math.max(0, t); const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60; return `${h}:${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`; };
const assColor = (hex, alpha = 0) => { const h = (hex || '#ffffff').replace('#', ''); const r = h.slice(0, 2), g = h.slice(2, 4), b = h.slice(4, 6); return `&H${alpha.toString(16).padStart(2, '0')}${b}${g}${r}`.toUpperCase(); };
const esc = (s) => String(s).replace(/\\/g, '＼').replace(/[{}]/g, '').replace(/\r?\n/g, '\\N');

export function buildAss(p) {
  const W = p.width, H = p.height; const segs = keptSegments(p);
  // tempo do vídeo original -> tempo do vídeo final
  const mapT = (t) => { let acc = 0; for (const [a, b] of segs) { if (t >= b) { acc += b - a; continue; } if (t > a) acc += t - a; break; } return acc; };
  const inKept = (s, e) => segs.some(([a, b]) => e > a && s < b);
  const st = p.captionStyle || {};
  const lines = [
    '[Script Info]', 'ScriptType: v4.00+', `PlayResX: ${W}`, `PlayResY: ${H}`, 'WrapStyle: 0', '',
    '[V4+ Styles]', 'Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding',
    `Style: Legenda,Arial,${st.size || 64},${assColor(st.color)},${assColor(st.color)},${st.box ? assColor('#000000', 0x55) : assColor('#000000')},${assColor('#000000', 0x66)},-1,0,0,0,100,100,0,0,${st.box ? 3 : 1},${st.box ? 14 : 4},0,5,${Math.round(W * 0.08)},${Math.round(W * 0.08)},0,1`,
    '', '[Events]', 'Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text',
  ];
  const ev = (layer, s, e, style, pos, text) => lines.push(`Dialogue: ${layer},${assTime(mapT(s))},${assTime(mapT(e))},${style},,0,0,0,,{\\an5\\pos(${Math.round(pos[0])},${Math.round(pos[1])})}${text}`);
  for (const c of p.captions || []) if (inKept(c.start, c.end)) ev(0, c.start, c.end, 'Legenda', [W / 2, (st.y ?? 0.72) * H], esc(st.upper ? c.text.toUpperCase() : c.text));
  (p.overlays || []).forEach((o, i) => {
    if (!inKept(o.start, o.end)) return;
    const name = `Texto${i}`;
    lines.splice(lines.indexOf('', lines.indexOf('[V4+ Styles]')), 0,
      `Style: ${name},Arial,${o.size || 72},${assColor(o.color)},${assColor(o.color)},${o.bg ? assColor(o.bg, 0x1A) : assColor('#000000')},${assColor('#000000', 0x66)},-1,0,0,0,100,100,0,0,${o.bg ? 3 : 1},${o.bg ? 16 : 4},0,5,${Math.round(W * 0.08)},${Math.round(W * 0.08)},0,1`);
    ev(1, o.start, o.end, name, [(o.x ?? 0.5) * W, (o.y ?? 0.2) * H], esc(o.text));
  });
  return lines.join('\n') + '\n';
}
