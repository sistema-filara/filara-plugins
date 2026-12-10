#!/usr/bin/env node
// Ferramenta de linha de comando do painel de vídeo — é por aqui que o Claude edita o projeto.
// Cada comando altera o project.json; o painel mostra a mudança na hora, destacada como "feita pelo Claude".
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
const HF = createRequire(import.meta.url)('./public/scene.js');

const ROOT = path.dirname(fileURLToPath(import.meta.url));
import { PROJETOS } from '../config.mjs';
const args = process.argv.slice(2);
const flag = (n, d) => { const i = args.indexOf('--' + n); if (i < 0) return d; const v = args[i + 1]; args.splice(i, 2); return v; };
const projName = flag('p', process.env.PAINEL_PROJETO);
const cmd = args.shift();
const uid = () => Math.random().toString(36).slice(2, 10);
const round = (n) => Math.round(n * 100) / 100;

function dir() {
  const base = PROJETOS;
  const name = projName || fs.readdirSync(base)[0];
  return path.join(base, name);
}
const rd = (f, d) => { try { return JSON.parse(fs.readFileSync(path.join(dir(), f), 'utf8')); } catch { return d; } };
function save(project, label) {
  if (label) fs.writeFileSync(path.join(dir(), 'label.txt'), label);
  fs.writeFileSync(path.join(dir(), 'project.json'), JSON.stringify(project, null, 2));
}
const load = () => { const p = rd('project.json'); for (const c of ['cuts', 'captions', 'overlays', 'motions', 'brolls', 'audios']) p[c] = p[c] || []; return p; };
const COLLS = ['captions', 'overlays', 'motions', 'brolls', 'audios', 'cuts'];
const findAny = (p, id) => { for (const c of COLLS) { const it = p[c].find((x) => x.id === id); if (it) return [c, it]; } return []; };
const parseVal = (v) => (v === '' ? '' : v.includes('|') ? v.split('|').map((x) => x.trim()) : isNaN(Number(v)) ? v : Number(v));
const kv = () => { const o = {}; for (const a of args) { const i = a.indexOf('='); if (i > 0) o[a.slice(0, i)] = parseVal(a.slice(i + 1)); } return o; };
const mediaCopy = (file) => { const d = path.join(dir(), 'media'); fs.mkdirSync(d, { recursive: true }); const name = path.basename(file).replace(/[^\w.\- ]/g, '_'); const dst = path.join(d, name); if (path.resolve(file) !== dst) fs.copyFileSync(file, dst); return 'media/' + name; };
const kindOf = (n) => (/\.(mp4|mov|webm|mkv)$/i.test(n) ? 'video' : /\.(png|jpe?g|webp|gif)$/i.test(n) ? 'image' : 'audio');

function groupWords(words, maxW = 4, maxC = 24) {
  const out = []; let cur = [];
  const flush = () => { if (!cur.length) return; const s = cur[0].start; let e = cur[cur.length - 1].end; if (e - s < 0.4) e = s + 0.4; out.push({ id: uid(), start: round(s), end: round(e), text: cur.map((w) => w.text).join(' ') }); cur = []; };
  words.forEach((w, i) => {
    cur.push(w);
    const next = words[i + 1];
    const len = cur.map((x) => x.text).join(' ').length;
    if (!next || /[.?!,;:]$/.test(w.text) || cur.length >= maxW || len > maxC || next.start - w.end > 0.45) flush();
  });
  for (let i = 0; i < out.length - 1; i++) if (out[i].end > out[i + 1].start) out[i].end = out[i + 1].start; // sem duas legendas ao mesmo tempo
  return out;
}

const cmds = {
  init() {
    const [video, nome] = args;
    if (!video || !nome) return console.error('uso: painel.mjs init <video> <nome>');
    const d = path.join(PROJETOS, nome); fs.mkdirSync(d, { recursive: true });
    if (!fs.existsSync(path.join(d, 'video.mp4'))) fs.copyFileSync(video, path.join(d, 'video.mp4'));
    const pr = JSON.parse(spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration', '-of', 'json', path.join(d, 'video.mp4')], { encoding: 'utf8' }).stdout);
    if (!fs.existsSync(path.join(d, 'transcript.json'))) { console.log('transcrevendo (Parakeet)…');
    spawnSync('npx', ['-y', 'hyperframes@latest', 'transcribe', 'video.mp4', '-d', '.', '-e', 'parakeet', '-l', 'pt'], { cwd: d, shell: true, stdio: 'inherit' }); }
    const words = JSON.parse(fs.readFileSync(path.join(d, 'transcript.json'), 'utf8'));
    fs.writeFileSync(path.join(d, 'words.json'), JSON.stringify(words));
    const project = {
      nome, video: 'video.mp4', duration: +pr.format.duration, width: pr.streams[0].width, height: pr.streams[0].height,
      captionStyle: { size: 64, y: 0.72, color: '#ffffff', box: false, upper: false },
      cuts: [], captions: groupWords(words), overlays: [],
    };
    fs.writeFileSync(path.join(d, 'project.json'), JSON.stringify(project, null, 2));
    console.log('projeto criado:', d);
  },
  // Corta os respiros (silêncios) do vídeo. Deixa uma folga de 0,12s em cada ponta pra não ficar seco.
  respiros() {
    const min = parseFloat(flag('min', '0.4')), noise = flag('ruido', '-32'); const pad = 0.12;
    const p = load(); const v = path.join(dir(), p.video);
    const r = spawnSync('ffmpeg', ['-hide_banner', '-i', v, '-af', `silencedetect=noise=${noise}dB:d=${min}`, '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
    const starts = [...r.matchAll(/silence_start: ([\d.]+)/g)].map((m) => +m[1]);
    const ends = [...r.matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1]);
    let n = 0;
    starts.forEach((s, i) => {
      const e = ends[i] ?? p.duration; const a = round(s + pad), b = round(e - pad);
      if (b - a < 0.15) return;
      if (p.cuts.some((c) => c.start < b && c.end > a)) return;
      p.cuts.push({ id: uid(), start: a, end: b, label: 'respiro' }); n++;
    });
    save(p, `${n} respiros cortados (silêncios acima de ${min}s)`); console.log(`${n} respiros cortados`);
  },
  cortar() { const [a, b] = args.map(Number); const p = load(); p.cuts.push({ id: uid(), start: a, end: b, label: 'corte' }); save(p, `Cortou ${a}s a ${b}s`); },
  devolver() { const [a] = args.map(Number); const p = load(); const before = p.cuts.length; p.cuts = p.cuts.filter((c) => !(c.start <= a && c.end >= a)); save(p, 'Devolveu trecho cortado'); console.log(before - p.cuts.length, 'corte(s) removido(s)'); },
  legenda() { // legenda <tempo|id> "novo texto"
    const [ref, ...t] = args; const text = t.join(' '); const p = load();
    const c = p.captions.find((x) => x.id === ref) || p.captions.find((x) => x.start <= +ref && x.end >= +ref);
    if (!c) return console.error('legenda não encontrada');
    c.text = text; save(p, `Legenda alterada: "${text.slice(0, 28)}"`);
  },
  texto() { // texto <ini> <fim> "texto" [--y 0.2] [--tamanho 80] [--cor #fff] [--fundo #000]
    const y = parseFloat(flag('y', '0.18')), size = parseInt(flag('tamanho', '80')), color = flag('cor', '#ffffff'), bg = flag('fundo', '');
    const [a, b, ...t] = args; const p = load();
    p.overlays.push({ id: uid(), start: +a, end: +b, text: t.join(' '), x: 0.5, y, size, color, bg, font: 'Inter', anim: 'pop', animOut: 'fade' });
    save(p, `Texto novo: "${t.join(' ').slice(0, 28)}"`);
  },
  estilo() { // estilo --tamanho 70 --y 0.7 --caixa 1
    const p = load(); const s = p.captionStyle;
    const t = flag('tamanho'), y = flag('y'), cor = flag('cor'), cx = flag('caixa'), up = flag('maiusculas'), ct = flag('contorno'), fo = flag('fonte');
    if (t) s.size = +t; if (y) s.y = +y; if (cor) s.color = cor; if (cx) s.box = cx === '1'; if (up) s.upper = up === '1'; if (ct) s.contorno = ct === '1'; if (fo) s.font = fo;
    save(p, 'Estilo das legendas alterado');
  },

  reagrupar() { // reagrupar <max palavras> [max letras]: refaz as legendas a partir da transcrição (perde edições de texto)
    const maxW = +(args[0] || 2), maxC = +(args[1] || 16); const p = load(); const words = JSON.parse(fs.readFileSync(path.join(dir(), 'words.json'), 'utf8'));
    p.captions = groupWords(words, maxW, maxC); save(p, `Legendas reagrupadas (até ${maxW} palavras)`); console.log(p.captions.length, 'legendas');
  },
  moldura() { // moldura cartao|cheio [fundo=#F3EEE6 y=0.585 w=0.86 h=0.395 raio=44 foco=40]
    const tipo = args.shift() || 'cartao'; const p = load(); const over = kv();
    p.moldura = tipo === 'cheio' ? { tipo: 'cheio' } : { ...HF.MOLDURA_PADRAO, ...(p.moldura && p.moldura.tipo === 'cartao' ? p.moldura : {}), ...over, tipo: 'cartao' };
    save(p, tipo === 'cheio' ? 'Moldura: vídeo em tela cheia' : 'Moldura: apresentador em cartão');
  },
  presets() {
    for (const [k, pr] of Object.entries(HF.presets)) {
      console.log(`\n${k}  —  ${pr.label} (${pr.dur}s padrão)\n  ${pr.desc}`);
      pr.fields.forEach((f) => console.log(`    ${f.key} = ${Array.isArray(f.def) ? f.def.join('|') : JSON.stringify(f.def)}   (${f.label}${f.options ? '; opções: ' + f.options.map((o) => o[0]).join(', ') : ''})`));
    }
    console.log('\nuso: painel.mjs motion <preset> <ini> <fim> campo=valor ...   (listas separadas por |, ex.: itens="ROSTO|VOZ|JEITO")');
  },
  motion() {
    const [preset, a, b, ...rest] = args; if (!HF.presets[preset]) return console.error('preset inválido. Veja: painel.mjs presets');
    args.splice(0, 3); const over = kv(); const p = load(); const it = HF.newMotion(preset, +a, +b - +a); Object.assign(it, over);
    p.motions.push(it); save(p, `Motion novo: ${HF.presets[preset].label}`); console.log('id', it.id);
  },
  editar() { // editar <id> campo=valor ...   (qualquer item: legenda, texto, motion, b-roll, áudio, corte)
    const id = args.shift(); const over = kv(); const p = load(); const [c, it] = findAny(p, id); if (!it) return console.error('id não encontrado (use: listar)');
    Object.assign(it, over); save(p, `${c === 'motions' ? 'Motion' : c === 'captions' ? 'Legenda' : c === 'overlays' ? 'Texto' : c === 'brolls' ? 'B-roll' : c === 'audios' ? 'Áudio' : 'Corte'} alterado`);
  },
  remover() { const id = args[0]; const p = load(); const [c] = findAny(p, id); if (!c) return console.error('id não encontrado'); p[c] = p[c].filter((x) => x.id !== id); save(p, 'Item removido'); },
  broll() { // broll <ini> <fim> <arquivo> [--modo full|pip] [--zoom in|out]
    const modo = flag('modo', 'full'), zoom = flag('zoom', ''); const [a, b, file] = args; const p = load(); const src = mediaCopy(file); const kind = kindOf(src);
    const it = { id: uid(), kind, src, start: +a, end: +b, mode: modo, zoom: zoom || (kind === 'image' ? 'in' : 'none'), mediaStart: 0, volume: 0 };
    p.brolls.push(it); save(p, `B-roll novo: ${path.basename(src)}`); console.log('id', it.id);
  },
  'broll-pronto'() { // broll-pronto <idDoItemPendente> <arquivo>  — preenche o B-roll que o Tiesco pediu pelo painel
    const [id, file] = args; const p = load(); const it = p.brolls.find((x) => x.id === id); if (!it) return console.error('item não encontrado');
    it.src = mediaCopy(file); it.kind = kindOf(it.src); delete it.gen; if (it.kind === 'image' && !it.zoom) it.zoom = 'in'; it.mediaStart = it.mediaStart || 0; it.volume = 0;
    save(p, `B-roll gerado: ${(it.prompt || '').slice(0, 28)}`);
  },
  audio() { // audio <ini> <fim> <arquivo> [--volume 0.25] [--tipo music|sfx]
    const vol = parseFloat(flag('volume', '0.25')), tipo = flag('tipo', 'music'); const [a, b, file] = args; const p = load();
    p.audios.push({ id: uid(), src: mediaCopy(file), akind: tipo, start: +a, end: +b, volume: vol, mediaStart: 0, fadeOut: 0.5 }); save(p, `${tipo === 'sfx' ? 'Efeito' : 'Música'} nova: ${path.basename(file)}`);
  },
  listar() {
    const p = load();
    console.log(`duração ${p.duration}s · ${p.width}x${p.height}`);
    console.log('CORTES:'); p.cuts.forEach((c) => console.log(`  ${c.start}-${c.end} (${c.id})`));
    console.log('LEGENDAS:'); p.captions.forEach((c) => console.log(`  [${c.id}] ${c.start}-${c.end}  ${c.text}`));
    console.log('TEXTOS:'); p.overlays.forEach((o) => console.log(`  [${o.id}] ${o.start}-${o.end}  ${o.text}`));
    console.log('MOTION:'); p.motions.forEach((m) => console.log(`  [${m.id}] ${m.start}-${m.end}  ${m.preset}  ${m.titulo || m.texto || m.nome || ''}`));
    console.log('B-ROLL:'); p.brolls.forEach((m) => console.log(`  [${m.id}] ${m.start}-${m.end}  ${m.kind}  ${m.src || m.prompt || ''}`));
    console.log('ÁUDIO:'); p.audios.forEach((m) => console.log(`  [${m.id}] ${m.start}-${m.end}  ${m.src}`));
  },
  pedidos() {
    const sub = args[0]; const f = path.join(dir(), 'pedidos.json');
    const all = () => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return []; } };
    const fmt = (x) => `[${x.id}] ${x.status}${x.tipo === 'broll' ? ` · B-ROLL (item ${x.itemId})` : ''}${x.tempo != null ? ` · em ${x.tempo.toFixed(1)}s` : ''}${x.selecionado ? ` · sobre ${x.selecionado}` : ''}\n   ${x.texto}`;
    if (sub === 'feito') { const l = all(); const x = l.find((y) => y.id === args[1]); if (x) x.status = 'feito'; fs.writeFileSync(f, JSON.stringify(l, null, 2)); return; }
    if (sub === 'watch') { // imprime uma linha a cada pedido novo (usado pelo Monitor)
      const seen = new Set(all().map((x) => x.id)); console.log('esperando pedidos do painel…');
      setInterval(() => { for (const x of all()) if (!seen.has(x.id)) { seen.add(x.id); console.log('PEDIDO ' + fmt(x).replace(/\n/g, ' ')); } }, 1000); return;
    }
    const l = all().filter((x) => x.status === 'pendente'); console.log(l.length ? l.map(fmt).join('\n') : 'nenhum pedido pendente');
  },
};

if (!cmds[cmd]) { console.log('comandos:', Object.keys(cmds).join(', ')); process.exit(cmd ? 1 : 0); }
cmds[cmd]();
