// Painel de edição de vídeo — servidor local (sem dependências, só Node + ffmpeg)
// Uso: node server.mjs [pasta-do-projeto]   (padrão: primeiro projeto em ./projetos)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { diffProjects, applyInverse, labelFor, buildAss, keptSegments, mapper, normalize } from './lib.mjs';
import { createRequire } from 'node:module';
const HFScene = createRequire(import.meta.url)('./public/scene.js');

const ROOT = path.dirname(fileURLToPath(import.meta.url));
import { PROJETOS, pastaProjeto } from '../config.mjs';
const PORT = Number(process.env.PORT || 4177);
const projArg = process.argv[2];
const PROJ_DIR = path.resolve(
  projArg ? (fs.existsSync(projArg) ? projArg : pastaProjeto(projArg)) : path.join(PROJETOS, fs.readdirSync(PROJETOS)[0])
);
const F = (n) => path.join(PROJ_DIR, n);
const readJson = (p, d) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return d; } };
const writeJson = (p, o) => fs.writeFileSync(p, JSON.stringify(o, null, 2));

let project = readJson(F('project.json'), null);
if (!project) { console.error('project.json não encontrado em', PROJ_DIR); process.exit(1); }
normalize(project); fs.mkdirSync(F('media'), { recursive: true });
let last = JSON.stringify(project);
let history = readJson(F('history.json'), []);
let pedidos = readJson(F('pedidos.json'), []);
const clients = new Set();

const uid = () => Math.random().toString(36).slice(2, 10);
const broadcast = (type) => { for (const c of clients) c.write(`data: ${JSON.stringify({ type })}\n\n`); };

function record(who, label, changes) {
  if (!changes.length) return null;
  const e = { id: uid(), who, label: label || labelFor(changes), ts: Date.now(), changes, undone: false, seen: who !== 'claude' };
  history.push(e);
  if (history.length > 500) history = history.slice(-500);
  writeJson(F('history.json'), history);
  return e;
}

// ---- Mudanças feitas fora do painel (o Claude editando o project.json) ----
let watchTimer;
fs.watch(F('project.json'), () => {
  clearTimeout(watchTimer);
  watchTimer = setTimeout(() => {
    const raw = fs.readFileSync(F('project.json'), 'utf8');
    let next; try { next = normalize(JSON.parse(raw)); } catch { return; }
    if (JSON.stringify(next) === last) return;
    const changes = diffProjects(JSON.parse(last), next);
    let label;
    try { label = fs.readFileSync(F('label.txt'), 'utf8').trim(); fs.unlinkSync(F('label.txt')); } catch {}
    project = next; last = JSON.stringify(next);
    record('claude', label, changes);
    broadcast('project');
  }, 250);
});

function saveFromUi(next, label) {
  const changes = diffProjects(JSON.parse(last), next);
  project = next; last = JSON.stringify(next);
  writeJson(F('project.json'), next);
  record('user', label, changes);
  broadcast('project');
}

// ---- Arquivos de apoio (proxy leve para o navegador + forma de onda) ----
const prep = { proxy: fs.existsSync(F('proxy.webm')), peaks: fs.existsSync(F('peaks.json')) };
function ffmpeg(args, cwd = PROJ_DIR) { return spawn('ffmpeg', ['-hide_banner', '-y', ...args], { cwd }); }
if (!prep.proxy) {
  const p = ffmpeg(['-i', project.video, '-vf', 'scale=-2:640', '-c:v', 'libvpx-vp9', '-b:v', '1M', '-deadline', 'realtime', '-cpu-used', '8', '-c:a', 'libopus', 'proxy.webm']);
  p.on('close', (c) => { prep.proxy = c === 0; broadcast('project'); });
}
if (!prep.peaks) {
  const p = spawn('ffmpeg', ['-v', 'error', '-i', F(project.video), '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], {});
  const chunks = []; p.stdout.on('data', (d) => chunks.push(d));
  p.on('close', () => {
    const buf = Buffer.concat(chunks); const n = buf.length / 2, step = 400; // 50ms
    const peaks = [];
    for (let i = 0; i < n; i += step) { let m = 0; for (let j = i; j < Math.min(n, i + step); j++) m = Math.max(m, Math.abs(buf.readInt16LE(j * 2))); peaks.push(+(m / 32768).toFixed(3)); }
    writeJson(F('peaks.json'), { step: 0.05, peaks }); prep.peaks = true; broadcast('project');
  });
}

// ---- Exportar ----
const job = { state: 'idle', pct: 0, file: null, error: null, modo: null };
const kindOf = (n) => (/\.(mp4|mov|webm|mkv)$/i.test(n) ? 'video' : /\.(png|jpe?g|webp|gif)$/i.test(n) ? 'image' : /\.(mp3|wav|m4a|aac|ogg)$/i.test(n) ? 'audio' : 'other');
const stamp = () => new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

// Rascunho rápido (ffmpeg): cortes + legendas + textos estáticos, sem animação/motion/B-roll
function exportRapido() {
  Object.assign(job, { state: 'running', pct: 0, file: null, error: null, modo: 'rapido' });
  const segs = keptSegments(project);
  fs.writeFileSync(F('subs.ass'), buildAss(project));
  let fc = '';
  segs.forEach((s, i) => { fc += `[0:v]trim=start=${s[0]}:end=${s[1]},setpts=PTS-STARTPTS[v${i}];[0:a]atrim=start=${s[0]}:end=${s[1]},asetpts=PTS-STARTPTS[a${i}];`; });
  fc += segs.map((_, i) => `[v${i}][a${i}]`).join('') + `concat=n=${segs.length}:v=1:a=1[vc][a];[vc]ass=subs.ass[v]`;
  fs.writeFileSync(F('filter.txt'), fc); fs.mkdirSync(F('export'), { recursive: true });
  const out = `export/${project.nome || 'video'}-rascunho-${stamp()}.mp4`;
  const total = segs.reduce((a, s) => a + s[1] - s[0], 0);
  const p = ffmpeg(['-i', project.video, '-/filter_complex', 'filter.txt', '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-crf', '20', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-progress', 'pipe:1', '-nostats', out]);
  let err = '';
  p.stdout.on('data', (d) => { const m = /out_time_ms=(\d+)/.exec(d.toString()); if (m) job.pct = Math.min(99, Math.round((Number(m[1]) / 1e6 / total) * 100)); });
  p.stderr.on('data', (d) => { err += d; });
  p.on('close', (c) => { if (c === 0) Object.assign(job, { state: 'done', pct: 100, file: out }); else Object.assign(job, { state: 'error', error: err.slice(-600) }); });
}

// Projeto HyperFrames gerado a partir do project.json (pasta hf/): é o que o motor de motion renderiza
function compileHf() {
  const hf = F('hf'); fs.mkdirSync(hf, { recursive: true }); fs.mkdirSync(path.join(hf, 'media'), { recursive: true });
  const copy = (src, dst) => { try { const a = fs.statSync(src); const b = fs.existsSync(dst) ? fs.statSync(dst) : null; if (!b || b.size !== a.size) fs.copyFileSync(src, dst); } catch {} };
  copy(F(project.video), path.join(hf, 'video.mp4'));
  for (const f of fs.readdirSync(F('media'))) copy(F(path.join('media', f)), path.join(hf, 'media', f));
  copy(path.join(ROOT, 'public', 'scene.js'), path.join(hf, 'scene.js')); copy(path.join(ROOT, 'public', 'vendor', 'gsap.min.js'), path.join(hf, 'gsap.min.js'));
  const segs = keptSegments(project); const mapT = mapper(project);
  const total = +segs.reduce((a, s) => a + s[1] - s[0], 0).toFixed(3);
  const P2 = JSON.parse(JSON.stringify(project)); const warnings = [];
  for (const c of ['captions', 'overlays', 'motions', 'brolls', 'audios']) {
    P2[c] = P2[c].map((it) => ({ ...it, start: +mapT(it.start).toFixed(3), end: +mapT(it.end).toFixed(3) })).filter((it) => it.end - it.start >= 0.05);
  }
  const pend = P2.brolls.filter((b) => !b.src || b.kind === 'pending').length; if (pend) warnings.push(`${pend} B-roll ainda sendo gerado (fica de fora)`);
  P2.brolls = P2.brolls.filter((b) => b.src && b.kind !== 'pending');
  let t = 0; const box = HFScene.videoBox(project);
  const vids = segs.map(([a, b], i) => { const d = +(b - a).toFixed(3); const h = `<video id="seg${i}" class="clip" src="video.mp4" data-start="${+t.toFixed(3)}" data-duration="${d}" data-media-start="${a}" data-track-index="0" data-has-audio="true" playsinline style="${box.css}"></video>`; t += d; return h; }).join('\n  ');
  const fonts = new Set(['Inter']); [P2.captionStyle.font, ...P2.overlays.map((o) => o.font), ...P2.motions.map((m) => m.fonte)].forEach((f) => f && fonts.add(f));
  if (P2.motions.some((m) => m.preset === 'capitulo')) fonts.add('Instrument Serif');
  const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="UTF-8"><meta name="viewport" content="width=${project.width}, height=${project.height}">
<script src="gsap.min.js"></script>
<style>*{margin:0;padding:0;box-sizing:border-box}html,body{margin:0;width:${project.width}px;height:${project.height}px;overflow:hidden;background:${box.bg}}
${[...fonts].map((f, i) => `.__font${i}{font-family:'${f}',Arial,sans-serif}`).join('\n')}
.__fontserif{font-family:'Instrument Serif',serif;font-style:italic}</style></head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${total}" data-width="${project.width}" data-height="${project.height}" style="position:relative;width:${project.width}px;height:${project.height}px;overflow:hidden;background:${box.bg}">
  ${vids}
</div>
<script src="scene.js"></script>
<script>
const P = ${JSON.stringify(P2)};
const tl = gsap.timeline({ paused: true });
HFScene.mount(document.getElementById('root'), P, gsap, tl, { mode: 'export' });
window.__timelines = window.__timelines || {};
window.__timelines['main'] = tl;
</script></body></html>`;
  fs.writeFileSync(path.join(hf, 'index.html'), html);
  fs.writeFileSync(path.join(hf, 'hyperframes.json'), JSON.stringify({ name: project.nome }, null, 2));
  return { total, warnings };
}

function exportMotion(quality) {
  Object.assign(job, { state: 'running', pct: 1, file: null, error: null, modo: 'motion', warnings: [] });
  let info; try { info = compileHf(); } catch (e) { return Object.assign(job, { state: 'error', error: String(e) }); }
  fs.mkdirSync(F('export'), { recursive: true });
  const out = `export/${project.nome || 'video'}-${quality === 'draft' ? 'previa' : 'final'}-${stamp()}.mp4`;
  const p = spawn('npx', ['-y', 'hyperframes@latest', 'render', 'hf', '-o', out, '-q', quality === 'draft' ? 'draft' : 'looks', '--fps', '30'], { cwd: PROJ_DIR, shell: true });
  let log = '';
  const onData = (d) => { const s = d.toString(); log += s; for (const m of s.matchAll(/@hf-progress (\{.*\})/g)) { try { job.pct = Math.min(99, JSON.parse(m[1]).pct); } catch {} } };
  p.stdout.on('data', onData); p.stderr.on('data', onData);
  p.on('close', (c) => { if (c === 0 && fs.existsSync(F(out))) Object.assign(job, { state: 'done', pct: 100, file: out, warnings: info.warnings }); else Object.assign(job, { state: 'error', error: log.slice(-700) }); });
}

// Respiros: acha silêncios e vira corte (com folga nas pontas)
function detectSilences(min) {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', F(project.video), '-af', `silencedetect=noise=-32dB:d=${min}`, '-f', 'null', '-'], { encoding: 'utf8' }).stderr;
  const starts = [...r.matchAll(/silence_start: ([\d.]+)/g)].map((m) => +m[1]); const ends = [...r.matchAll(/silence_end: ([\d.]+)/g)].map((m) => +m[1]);
  return starts.map((s, i) => [+(s + 0.12).toFixed(2), +((ends[i] ?? project.duration) - 0.12).toFixed(2)]).filter(([a, b]) => b - a >= 0.15);
}

// ---- HTTP ----
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webm': 'video/webm', '.mp4': 'video/mp4', '.svg': 'image/svg+xml' };
const body = (req) => new Promise((res) => { let b = ''; req.on('data', (d) => (b += d)); req.on('end', () => { try { res(JSON.parse(b || '{}')); } catch { res({}); } }); });
const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); };

function serveFile(req, res, file) {
  if (!fs.existsSync(file)) { res.writeHead(404); return res.end('not found'); }
  const st = fs.statSync(file); const type = MIME[path.extname(file)] || 'application/octet-stream';
  const range = req.headers.range;
  if (range) {
    const m = /bytes=(\d*)-(\d*)/.exec(range); const s = m[1] ? +m[1] : 0; const e = m[2] ? +m[2] : st.size - 1;
    res.writeHead(206, { 'Content-Type': type, 'Content-Range': `bytes ${s}-${e}/${st.size}`, 'Accept-Ranges': 'bytes', 'Content-Length': e - s + 1 });
    fs.createReadStream(file, { start: s, end: e }).pipe(res);
  } else {
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  }
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x'); const p = url.pathname;
  try {
    if (p === '/events') {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
      res.write('data: {"type":"hello"}\n\n'); clients.add(res); req.on('close', () => clients.delete(res)); return;
    }
    if (p === '/api/project' && req.method === 'GET') return send(res, 200, { project, history, pedidos, prep, job });
    if (p === '/api/project' && req.method === 'POST') { const b = await body(req); saveFromUi(b.project, b.label); return send(res, 200, { ok: true }); }
    if (p === '/api/undo' && req.method === 'POST') {
      const { id } = await body(req); const e = history.find((x) => x.id === id);
      if (!e || e.undone) return send(res, 404, { error: 'nada pra desfazer' });
      const next = applyInverse(JSON.parse(last), e.changes); e.undone = true; e.seen = true;
      const changes = diffProjects(JSON.parse(last), next);
      project = next; last = JSON.stringify(next); writeJson(F('project.json'), next);
      record('user', `Desfez: ${e.label}`, changes); writeJson(F('history.json'), history); broadcast('project'); return send(res, 200, { ok: true });
    }
    if (p === '/api/seen' && req.method === 'POST') { const { id } = await body(req); history.forEach((e) => { if (!id || e.id === id) e.seen = true; }); writeJson(F('history.json'), history); broadcast('project'); return send(res, 200, { ok: true }); }
    if (p === '/api/pedido' && req.method === 'POST') {
      const b = await body(req); if (!b.texto) return send(res, 400, { error: 'vazio' });
      pedidos.push({ id: uid(), texto: b.texto, tempo: b.tempo ?? null, selecionado: b.selecionado ?? null, tipo: b.tipo || 'edicao', itemId: b.itemId || null, ts: Date.now(), status: 'pendente' });
      writeJson(F('pedidos.json'), pedidos); broadcast('project'); return send(res, 200, { ok: true });
    }
    if (p === '/api/export' && req.method === 'POST') { const b = await body(req); if (job.state !== 'running') (b.modo === 'rapido' ? exportRapido() : exportMotion(b.qualidade || 'draft')); return send(res, 200, job); }
    if (p === '/api/respiros' && req.method === 'POST') {
      const { min } = await body(req); const next = JSON.parse(last); let n = 0;
      for (const [a, b] of detectSilences(min || 0.4)) if (!next.cuts.some((c) => c.start < b && c.end > a)) { next.cuts.push({ id: uid(), start: a, end: b, label: 'respiro' }); n++; }
      saveFromUi(next, n ? `${n} respiros cortados (silêncios acima de ${min || 0.4}s)` : undefined); return send(res, 200, { n });
    }
    if (p === '/api/media' && req.method === 'GET') return send(res, 200, { files: fs.readdirSync(F('media')).map((f) => ({ name: f, src: 'media/' + f, kind: kindOf(f), size: fs.statSync(F(path.join('media', f))).size })).filter((f) => f.kind !== 'other') });
    if (p === '/api/media' && req.method === 'POST') {
      const name = path.basename(url.searchParams.get('name') || 'arquivo').replace(/[^\w.\- ]/g, '_'); const chunks = [];
      await new Promise((r) => { req.on('data', (d) => chunks.push(d)); req.on('end', r); });
      fs.writeFileSync(F(path.join('media', name)), Buffer.concat(chunks)); broadcast('project'); return send(res, 200, { src: 'media/' + name, kind: kindOf(name), name });
    }
    if (p === '/api/compile' && req.method === 'POST') return send(res, 200, compileHf());
    if (p === '/api/export' && req.method === 'GET') return send(res, 200, job);
    if (p === '/api/peaks') return send(res, 200, readJson(F('peaks.json'), { step: 0.05, peaks: [] }));
    if (p === '/api/words') return send(res, 200, readJson(F('words.json'), []));
    if (p === '/media/proxy') return serveFile(req, res, F('proxy.webm'));
    if (p.startsWith('/media/')) return serveFile(req, res, F(path.join('media', decodeURIComponent(path.basename(p)))));
    if (p.startsWith('/export/')) return serveFile(req, res, F(path.join('export', path.basename(p))));
    const file = path.join(ROOT, 'public', p === '/' ? 'index.html' : p.replace(/\.\./g, ''));
    return serveFile(req, res, file);
  } catch (e) { console.error(e); send(res, 500, { error: String(e) }); }
}).listen(PORT, () => console.log(`Painel de vídeo: http://localhost:${PORT}  (projeto: ${PROJ_DIR})`));
