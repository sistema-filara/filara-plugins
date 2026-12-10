// Painel de Vídeo — interface
const $ = (s, r = document) => r.querySelector(s);
const uid = () => Math.random().toString(36).slice(2, 10);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = (t) => { t = Math.max(0, t || 0); const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s.toFixed(2).padStart(5, '0')}`; };
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const H = window.HFScene;

const KIND_NAME = { captions: 'Legenda', overlays: 'Texto', motions: 'Motion', brolls: 'B-roll', audios: 'Áudio', cuts: 'Corte' };
const ROWS = [
  { coll: 'cuts', row: '#rowVid', cls: 'cuti' }, { coll: 'captions', row: '#rowCap', cls: 'capi' }, { coll: 'overlays', row: '#rowOvl', cls: 'ovli' },
  { coll: 'motions', row: '#rowMot', cls: 'moti' }, { coll: 'brolls', row: '#rowBrl', cls: 'bri' }, { coll: 'audios', row: '#rowAud', cls: 'audi' },
];
const COLLS = ROWS.map((r) => r.coll);

let S = { project: null, history: [], pedidos: [], prep: {}, job: {} };
let P = null, sel = null, pps = 40, tab = 'insert', busy = false, markIn = null, markOut = null, peaks = null, lib = [], stageK = 1;
let knownIds = new Set(), commitTimer = null, genDraft = { prompt: '', tipo: 'video', dur: 4, mode: 'full' };
const scene = { tl: null, entries: [] };
const video = $('#video');

// ---------- dados ----------
async function api(path, body) {
  const r = await fetch(path, body === undefined ? {} : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  return r.json();
}
async function loadLib() { lib = (await api('/api/media')).files || []; }
async function load(first = false) {
  const d = await api('/api/project');
  const newClaude = d.history.filter((e) => e.who === 'claude' && !knownIds.has(e.id));
  d.history.forEach((e) => knownIds.add(e.id));
  S = d;
  if (!busy && !commitTimer) P = JSON.parse(JSON.stringify(d.project));
  COLLS.forEach((c) => { P[c] = P[c] || []; });
  if (first) { $('#projname').textContent = P.nome; $('#stage').style.aspectRatio = `${P.width}/${P.height}`; fit(); }
  if (S.prep.proxy && !video.src) { video.src = '/media/proxy'; $('#loading').classList.remove('on'); } else if (!S.prep.proxy) $('#loading').classList.add('on');
  if (S.prep.peaks && !peaks) peaks = await api('/api/peaks');
  await loadLib();
  renderAll();
  if (!first) newClaude.forEach(toast);
}
function commit(label, now = false) {
  clearTimeout(commitTimer);
  const go = async () => { commitTimer = null; await api('/api/project', { project: P, label }); };
  if (now) { commitTimer = null; return go(); }
  commitTimer = setTimeout(go, 450);
}
function fit() { pps = clamp(($('#scroller').clientWidth - 30) / P.duration, 10, 240); $('#zoom').value = pps; }
const findItem = (coll, id) => (P[coll] || []).find((x) => x.id === id);
const mediaUrl = (src) => src;

// ---------- destaque do que o Claude mexeu ----------
function freshMap() {
  const m = new Map();
  for (const e of S.history) if (e.who === 'claude' && !e.seen && !e.undone) for (const c of e.changes) if (c.op !== 'remove') m.set(c.coll + ':' + c.id, m.get(c.coll + ':' + c.id) === 'add' ? 'add' : c.op);
  return m;
}

// ---------- render geral ----------
function renderAll() { if (!P) return; renderTimeline(); rebuildScene(); renderPanel(); renderBadges(); updateExportBtn(); }
function renderBadges() {
  const n = S.history.filter((e) => e.who === 'claude' && !e.seen && !e.undone).length; const b = $('#badge'); b.hidden = !n; b.textContent = n;
  const q = S.pedidos.filter((p) => p.status === 'pendente').length; const a = $('#askbadge'); a.hidden = !q; a.textContent = q;
}

// ---------- timeline ----------
function itemLabel(coll, it) {
  if (coll === 'captions' || coll === 'overlays') return it.text;
  if (coll === 'motions') return `${H.presets[it.preset]?.label || it.preset}: ${it.linha1 || it.titulo || it.texto || it.nome || (it.itens || []).join(' · ') || ''}`;
  if (coll === 'brolls') return it.kind === 'pending' ? `⏳ gerando: ${it.prompt || ''}` : `${it.kind === 'video' ? '▶' : '▣'} ${(it.src || '').split('/').pop()}`;
  if (coll === 'audios') return `♪ ${(it.src || '').split('/').pop()}`;
  return it.label || 'corte';
}
function itemClass(coll, id) { const f = freshMap().get(coll + ':' + id); return (f ? ' fresh-' + (f === 'add' ? 'add' : 'upd') : '') + (sel && sel.coll === coll && sel.id === id ? ' sel' : ''); }

function renderTimeline() {
  const W = Math.ceil(P.duration * pps); $('#tlc').style.width = W + 'px';
  const r = $('#rowRuler'); r.innerHTML = '';
  const step = pps >= 100 ? 0.5 : pps >= 50 ? 1 : pps >= 25 ? 2 : 5;
  for (let t = 0; t <= P.duration; t += step) { const d = document.createElement('div'); d.className = 'tick'; d.style.left = t * pps + 'px'; d.textContent = fmt(t).replace(/\.00$/, ''); r.appendChild(d); }
  const cv = $('#wave'); const HH = 66; cv.width = W; cv.height = HH; cv.style.width = W + 'px';
  const g = cv.getContext('2d'); g.clearRect(0, 0, W, HH);
  if (peaks) { g.fillStyle = '#5b6b94'; for (let x = 0; x < W; x++) { const v = peaks.peaks[Math.floor(x / pps / peaks.step)] || 0; const h = Math.max(1, v * (HH - 8)); g.fillRect(x, (HH - h) / 2, 1, h); } }
  for (const R of ROWS) {
    const row = $(R.row); [...row.querySelectorAll('.item')].forEach((n) => n.remove());
    P[R.coll].forEach((it) => row.appendChild(mkItem(R.coll, it, R.cls, itemLabel(R.coll, it))));
  }
  const rs = $('#rangeSel');
  if (markIn != null && markOut != null && markOut > markIn) { rs.style.display = 'block'; rs.style.left = markIn * pps + 'px'; rs.style.width = (markOut - markIn) * pps + 'px'; } else rs.style.display = 'none';
  updatePlayhead();
}
function mkItem(coll, it, cls, label) {
  const d = document.createElement('div');
  d.className = 'item ' + cls + (coll === 'brolls' && it.kind === 'pending' ? ' pend' : '') + itemClass(coll, it.id);
  d.dataset.coll = coll; d.dataset.id = it.id;
  d.style.left = it.start * pps + 'px'; d.style.width = Math.max(4, (it.end - it.start) * pps) + 'px'; d.title = label;
  d.innerHTML = `<span class="h l"></span>${esc(label)}<span class="h r"></span>`;
  d.addEventListener('pointerdown', (e) => itemDown(e, coll, it.id, d));
  return d;
}
function itemDown(e, coll, id, node) {
  e.stopPropagation(); e.preventDefault();
  const it = findItem(coll, id); sel = { coll, id }; if (tab === 'insert') setTab('props');
  const handle = e.target.classList.contains('h') ? (e.target.classList.contains('l') ? 'l' : 'r') : 'm';
  const x0 = e.clientX; const orig = { start: it.start, end: it.end }; let moved = false; busy = true;
  node.setPointerCapture(e.pointerId);
  const mv = (ev) => {
    const dt = (ev.clientX - x0) / pps; if (Math.abs(ev.clientX - x0) > 3) moved = true; if (!moved) return;
    if (handle === 'm') { const len = orig.end - orig.start; it.start = clamp(orig.start + dt, 0, P.duration - len); it.end = it.start + len; }
    else if (handle === 'l') it.start = clamp(orig.start + dt, 0, orig.end - 0.1);
    else it.end = clamp(orig.end + dt, orig.start + 0.1, P.duration);
    it.start = +it.start.toFixed(2); it.end = +it.end.toFixed(2);
    node.style.left = it.start * pps + 'px'; node.style.width = Math.max(4, (it.end - it.start) * pps) + 'px';
  };
  const up = () => { node.removeEventListener('pointermove', mv); node.removeEventListener('pointerup', up); busy = false; if (moved) commit(null, true); else seek(it.start + 0.01); renderAll(); };
  node.addEventListener('pointermove', mv); node.addEventListener('pointerup', up);
  document.querySelectorAll('.item.sel').forEach((n) => n.classList.remove('sel')); node.classList.add('sel'); renderPanel();
}
const timeAt = (e) => { const r = $('#tlc').getBoundingClientRect(); return clamp((e.clientX - r.left) / pps, 0, P.duration); };
function scrub(e) { const mv = (ev) => seek(timeAt(ev)); const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); }; seek(timeAt(e)); window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); }
$('#rowRuler').addEventListener('pointerdown', scrub);
for (const id of ['#rowCap', '#rowOvl', '#rowMot', '#rowBrl', '#rowAud']) $(id).addEventListener('pointerdown', (e) => { if (!e.target.closest('.item')) { sel = null; renderPanel(); renderTimeline(); scrub(e); } });
$('#rowVid').addEventListener('pointerdown', (e) => {
  if (e.target.closest('.item')) return;
  if (!e.shiftKey) { sel = null; renderPanel(); renderTimeline(); return scrub(e); }
  const a = timeAt(e); markIn = a; markOut = a; busy = true;
  const mv = (ev) => { const b = timeAt(ev); markIn = Math.min(a, b); markOut = Math.max(a, b); renderTimeline(); };
  const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); busy = false; if (markOut - markIn > 0.1) cutRange(); else { markIn = markOut = null; renderTimeline(); } };
  window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
});
function cutRange() {
  if (markIn == null || markOut == null || markOut - markIn < 0.05) return;
  P.cuts.push({ id: uid(), start: +markIn.toFixed(2), end: +markOut.toFixed(2), label: 'corte' }); markIn = markOut = null; commit(null, true); renderAll();
}

// ---------- vídeo / preview (cena montada com o MESMO código do render final) ----------
function seek(t) { video.currentTime = clamp(t, 0, P.duration); updatePlayhead(); applyScene(video.currentTime); }
function togglePlay() { if (video.paused) video.play(); else { video.pause(); applyScene(video.currentTime); } }
const cutAt = (t) => P.cuts.find((c) => t >= c.start && t < c.end - 0.02);
let lastT = -1;
function frame() {
  if (P && !busy) {
    const t = video.currentTime;
    if (!video.paused && $('#skipCuts').checked) { const c = cutAt(t); if (c) { if (c.end >= P.duration - 0.05) video.pause(); else video.currentTime = c.end; } }
    if (t !== lastT || !video.paused) { lastT = t; updatePlayhead(); applyScene(t); }
  }
  $('#btnPlay').textContent = video.paused ? '▶' : '⏸';
  requestAnimationFrame(frame);
}
function updatePlayhead() {
  const t = video.currentTime || 0; $('#ph').style.left = t * pps + 'px'; $('#time').textContent = `${fmt(t)} / ${fmt(P.duration)}`;
  const sc = $('#scroller'); const x = t * pps; if (!video.paused && (x < sc.scrollLeft || x > sc.scrollLeft + sc.clientWidth - 40)) sc.scrollLeft = x - 40;
}
function applyMoldura() { if (!P) return; const b = H.videoBox(P, stageK); video.style.cssText = b.css + 'background:#000'; $('#stage').style.background = b.bg; }
function fitStage() { if (!P) return; stageK = $('#stage').clientWidth / P.width; $('#canvas').style.transform = `scale(${stageK})`; applyMoldura(); }
new ResizeObserver(fitStage).observe($('#stage'));

function rebuildScene() {
  const cv = $('#canvas'); cv.innerHTML = ''; cv.style.width = P.width + 'px'; cv.style.height = P.height + 'px';
  if (scene.tl) scene.tl.kill(); scene.entries.forEach((e) => { if (e.media) e.media.pause(); });
  scene.tl = gsap.timeline({ paused: true });
  scene.entries = H.mount(cv, P, gsap, scene.tl, { mode: 'panel' }); applyMoldura();
  const fm = freshMap();
  cv.querySelectorAll('.hf-pos').forEach((p) => {
    if (sel && p.dataset.coll === sel.coll && p.dataset.id === sel.id) p.classList.add('sel');
    if (fm.has(p.dataset.coll + ':' + p.dataset.id)) p.classList.add('fresh');
  });
  fitStage(); applyScene(video.currentTime || 0);
}
function applyScene(t) {
  if (!scene.tl) return; const playing = !video.paused;
  for (const e of scene.entries) {
    const vis = t >= e.start - 1e-6 && t < e.end; e.el.style.display = vis ? '' : 'none';
    if (!e.media) continue;
    if (vis) {
      const want = (e.mediaStart || 0) + (t - e.start);
      if (e.coll === 'audios') e.media.volume = clamp(e.volume ?? 0.25, 0, 1);
      if (!playing) { if (Math.abs(e.media.currentTime - want) > 0.06) { try { e.media.currentTime = want; } catch {} } e.media.pause(); }
      else { if (Math.abs(e.media.currentTime - want) > 0.4) { try { e.media.currentTime = want; } catch {} } if (e.media.paused) e.media.play().catch(() => {}); }
    } else if (!e.media.paused) e.media.pause();
  }
  scene.tl.time(t);
}

// arrastar textos/legendas/motion direto no vídeo
$('#canvas').addEventListener('pointerdown', (e) => {
  const pos = e.target.closest('.hf-pos'); if (!pos) return; e.preventDefault();
  const coll = pos.dataset.coll, id = pos.dataset.id; sel = { coll, id }; setTab('props'); busy = true; pos.setPointerCapture(e.pointerId);
  const it = coll === 'captions' ? null : findItem(coll, id); const r = $('#stage').getBoundingClientRect(); let moved = false;
  const mv = (ev) => {
    moved = true; const ny = +clamp((ev.clientY - r.top) / r.height, 0.03, 0.97).toFixed(3); const nx = +clamp((ev.clientX - r.left) / r.width, 0.05, 0.95).toFixed(3);
    if (coll === 'captions') { P.captionStyle.y = ny; pos.style.top = ny * P.height + 'px'; } else { it.x = nx; it.y = ny; pos.style.left = nx * P.width + 'px'; pos.style.top = ny * P.height + 'px'; }
  };
  const up = () => { pos.removeEventListener('pointermove', mv); pos.removeEventListener('pointerup', up); busy = false; if (moved) commit(null, true); renderAll(); };
  pos.addEventListener('pointermove', mv); pos.addEventListener('pointerup', up); renderPanel();
});

// ---------- painel lateral ----------
function setTab(t) { tab = t; document.querySelectorAll('#tabs button').forEach((x) => x.classList.toggle('on', x.dataset.tab === t)); renderPanel(); }
document.querySelectorAll('#tabs button').forEach((b) => b.addEventListener('click', () => setTab(b.dataset.tab)));
function renderPanel() {
  if (!P) return; const el = $('#panel'); const ae = document.activeElement;
  if (ae && el.contains(ae) && ['TEXTAREA', 'INPUT', 'SELECT'].includes(ae.tagName) && ae.type !== 'range' && tab !== 'changes') return;
  if (tab === 'changes') return renderChanges(el);
  if (tab === 'ask') return renderAsk(el);
  if (tab === 'props') return renderEdit(el);
  renderInsert(el);
}

// ---- aba Inserir ----
const GUIDE = `<details><summary>O que dá (e o que não dá) pra fazer aqui</summary>
<ul class="ok">
<li><b>Dá:</b> cortar respiros sozinho ou à mão, e devolver qualquer corte.</li>
<li><b>Dá:</b> editar o texto, o tempo, o estilo e a animação de cada legenda e de cada texto.</li>
<li><b>Dá:</b> inserir motion pronto (botões, título, nome/cargo, lista, número, selo) e mudar tudo neles.</li>
<li><b>Dá:</b> B-roll de arquivo, arrastado pra cá, ou gerado com IA pelo Claude (HeyGen).</li>
<li><b>Dá:</b> música e efeitos, com volume e fade final.</li>
<li><b>Dá:</b> ver o que o Claude mudou (destaque verde/amarelo), aprovar ou desfazer só aquela mudança.</li>
<li><b>Dá:</b> exportar pelo HyperFrames. O que você vê aqui é o que sai no vídeo.</li></ul>
<ul class="no">
<li><b>Ainda não:</b> mexer em texto que já vem gravado dentro do vídeo de origem (ex.: título que o HeyGen/Motion queimou). O vídeo precisa vir limpo e o texto entra como camada.</li>
<li><b>Ainda não:</b> trocar a ordem dos trechos, transições entre cortes, efeitos de cor, várias câmeras.</li>
<li><b>Ainda não:</b> destacar a palavra que está sendo falada na legenda.</li></ul></details>`;

function renderInsert(el) {
  const t = video.currentTime;
  const cards = Object.entries(H.presets).map(([k, p]) => `<button class="card" data-motion="${k}"><span class="ic">${esc(p.icon)}</span><b>${esc(p.label)}</b><small>${esc(p.desc)}</small></button>`).join('');
  const libHtml = lib.length ? lib.map((f, i) => `<div class="libitem"><div class="th">${f.kind === 'image' ? `<img src="${f.src}">` : f.kind === 'video' ? `<video src="${f.src}#t=0.5" preload="metadata" muted></video>` : '♪'}</div><div class="nm" title="${esc(f.name)}">${esc(f.name)}</div><button data-lib="${i}">${f.kind === 'audio' ? '+ Música no cursor' : '+ B-roll no cursor'}</button></div>`).join('') : '<div class="hint">Nenhum arquivo ainda. Suba um ou solte em cima do vídeo.</div>';
  el.innerHTML = `<h3>Cortes</h3>
    <div class="field"><label>Cortar respiros: pausas maiores que</label><select id="rsMin">${[0.3, 0.4, 0.6, 0.8, 1].map((v) => `<option value="${v}" ${v === 0.4 ? 'selected' : ''}>${v.toString().replace('.', ',')} s</option>`).join('')}</select></div>
    <div class="row-actions"><button id="btnResp" class="primary">✂ Cortar respiros</button><button id="btnUncut" class="danger" ${P.cuts.length ? '' : 'disabled'}>Devolver todos os cortes</button></div>
    <p class="hint">Corte manual: marque o trecho com <span class="kbd">I</span> e <span class="kbd">O</span> e aperte <span class="kbd">X</span>, ou segure <span class="kbd">Shift</span> e arraste na faixa do vídeo.</p>
    <h3>Legendas e textos</h3>
    <div class="cards"><button class="card" id="addCap"><span class="ic">Aa</span><b>+ Legenda aqui</b><small>No ponto atual (${fmt(t)}). Atalho N</small></button><button class="card" id="addOvl"><span class="ic">T</span><b>+ Texto na tela</b><small>Título ou frase solta. Atalho T</small></button></div>
    <h3>Motion (motor HyperFrames)</h3>
    <div class="cards">${cards}</div>
    <p class="hint">Entra no ponto atual do vídeo. Tudo fica editável na aba <b>Editar</b>: texto, cores, tamanho, fonte, tempo e posição.</p>
    <h3>B-roll e áudio</h3>
    <div class="row-actions"><label class="primary" style="cursor:pointer;border-radius:6px;padding:5px 12px;font-weight:600">⬆ Subir arquivos<input type="file" id="fileUp" multiple accept="video/*,image/*,audio/*" hidden></label></div>
    <div class="field" style="margin-top:12px"><label>✨ Gerar B-roll com IA (o Claude gera e coloca aqui)</label>
      <textarea id="genPrompt" placeholder="Ex.: close em mãos digitando num notebook, luz de escritório, estilo cinematográfico">${esc(genDraft.prompt)}</textarea></div>
    <div class="two"><div class="field"><label>Tipo</label><select id="genTipo"><option value="video" ${genDraft.tipo === 'video' ? 'selected' : ''}>Vídeo curto</option><option value="imagem" ${genDraft.tipo === 'imagem' ? 'selected' : ''}>Imagem</option></select></div>
      <div class="field"><label>Duração (${genDraft.dur}s)</label><input type="range" id="genDur" min="2" max="10" value="${genDraft.dur}"></div></div>
    <div class="field"><label>Como aparece</label><select id="genMode"><option value="full" ${genDraft.mode === 'full' ? 'selected' : ''}>Tela cheia</option><option value="pip" ${genDraft.mode === 'pip' ? 'selected' : ''}>Janela sobre o vídeo</option></select></div>
    <div class="row-actions"><button id="btnGen" class="primary">Gerar no ponto ${fmt(t)}</button></div>
    <h3>Biblioteca</h3><div class="lib">${libHtml}</div>
    ${GUIDE}`;
  el.querySelectorAll('[data-motion]').forEach((b) => (b.onclick = () => addMotion(b.dataset.motion)));
  $('#addCap').onclick = addCaption; $('#addOvl').onclick = addOverlay;
  $('#btnResp').onclick = async () => { const r = await api('/api/respiros', { min: +$('#rsMin').value }); flash(r.n ? `${r.n} respiros cortados.` : 'Nenhum respiro novo nessa sensibilidade.'); load(); };
  $('#btnUncut').onclick = () => { P.cuts = []; commit('Devolveu todos os cortes', true); renderAll(); };
  el.querySelectorAll('[data-lib]').forEach((b) => (b.onclick = () => insertFromLib(lib[+b.dataset.lib])));
  $('#fileUp').onchange = async (e) => { for (const f of e.target.files) await upload(f); await loadLib(); renderPanel(); flash('Arquivos na biblioteca.'); };
  const gd = () => { genDraft = { prompt: $('#genPrompt').value, tipo: $('#genTipo').value, dur: +$('#genDur').value, mode: $('#genMode').value }; };
  ['#genPrompt', '#genTipo', '#genDur', '#genMode'].forEach((s) => ($(s).oninput = gd)); $('#genDur').oninput = () => { gd(); $('#genDur').previousElementSibling.textContent = `Duração (${genDraft.dur}s)`; };
  $('#btnGen').onclick = genBroll;
}

async function upload(f) { await fetch('/api/media?name=' + encodeURIComponent(f.name), { method: 'POST', body: f }); }
const probe = (src, tag) => new Promise((res) => { const v = document.createElement(tag); v.preload = 'metadata'; v.onloadedmetadata = () => res(v.duration || 4); v.onerror = () => res(4); v.src = src; });
async function insertFromLib(f, at) {
  const t = at ?? video.currentTime; const dur = f.kind === 'image' ? 3 : await probe(f.src, f.kind === 'audio' ? 'audio' : 'video');
  const start = +t.toFixed(2);
  if (f.kind === 'audio') { const it = { id: uid(), src: f.src, akind: 'music', start, end: +Math.min(P.duration, start + dur).toFixed(2), volume: 0.25, mediaStart: 0, fadeOut: 0.5 }; P.audios.push(it); sel = { coll: 'audios', id: it.id }; }
  else { const it = { id: uid(), kind: f.kind, src: f.src, start, end: +Math.min(P.duration, start + Math.min(dur, 6)).toFixed(2), mode: 'full', zoom: f.kind === 'image' ? 'in' : 'none', mediaStart: 0, volume: 0 }; P.brolls.push(it); sel = { coll: 'brolls', id: it.id }; }
  commit(null, true); setTab('props'); renderAll();
}
async function genBroll() {
  if (!genDraft.prompt.trim()) return flash('Descreva o B-roll primeiro.');
  const t = +video.currentTime.toFixed(2); const it = { id: uid(), kind: 'pending', gen: genDraft.tipo, prompt: genDraft.prompt.trim(), start: t, end: +Math.min(P.duration, t + genDraft.dur).toFixed(2), mode: genDraft.mode, zoom: 'none' };
  P.brolls.push(it); sel = { coll: 'brolls', id: it.id }; await commit(null, true);
  await api('/api/pedido', { tipo: 'broll', itemId: it.id, tempo: t, texto: `Gerar B-roll (${genDraft.tipo === 'video' ? 'vídeo' : 'imagem'}, ${genDraft.dur}s, ${genDraft.mode === 'full' ? 'tela cheia' : 'janela'}): ${it.prompt}` });
  genDraft.prompt = ''; flash('Pedido enviado. O bloco fica marcado "gerando" até o Claude colocar o B-roll.'); setTab('props'); load();
}
function addMotion(key) { const it = H.newMotion(key, +video.currentTime.toFixed(2)); it.end = +Math.min(P.duration, it.end).toFixed(2); P.motions.push(it); sel = { coll: 'motions', id: it.id }; commit(null, true); setTab('props'); renderAll(); }
function addCaption() { const t = video.currentTime; const c = { id: uid(), start: +t.toFixed(2), end: +Math.min(P.duration, t + 1.5).toFixed(2), text: 'Nova legenda' }; P.captions.push(c); sel = { coll: 'captions', id: c.id }; commit(null, true); setTab('props'); renderAll(); }
function addOverlay() { const t = video.currentTime; const o = { id: uid(), start: +t.toFixed(2), end: +Math.min(P.duration, t + 3).toFixed(2), text: 'Novo texto', x: 0.5, y: 0.18, size: 80, color: '#ffffff', bg: '', font: 'Inter', anim: 'pop', animOut: 'fade' }; P.overlays.push(o); sel = { coll: 'overlays', id: o.id }; commit(null, true); setTab('props'); renderAll(); }
function deleteSel() { if (!sel) return; P[sel.coll] = P[sel.coll].filter((x) => x.id !== sel.id); sel = null; commit(null, true); renderAll(); }
function dupSel() { const it = sel && findItem(sel.coll, sel.id); if (!it) return; const len = it.end - it.start; const c = { ...JSON.parse(JSON.stringify(it)), id: uid(), start: +Math.min(it.end, P.duration - len).toFixed(2) }; c.end = +(c.start + len).toFixed(2); P[sel.coll].push(c); sel = { coll: sel.coll, id: c.id }; commit(null, true); renderAll(); }
function splitCaption() {
  const c = sel && findItem('captions', sel.id); const t = video.currentTime; if (!c || t <= c.start + 0.1 || t >= c.end - 0.1) return;
  const w = c.text.split(/\s+/); if (w.length < 2) return; const k = clamp(Math.round((w.length * (t - c.start)) / (c.end - c.start)), 1, w.length - 1);
  const b = { id: uid(), start: +t.toFixed(2), end: c.end, text: w.slice(k).join(' ') }; c.end = +t.toFixed(2); c.text = w.slice(0, k).join(' '); P.captions.push(b); commit(null, true); renderAll();
}

// ---- aba Editar (formulário gerado a partir do esquema: tudo editável) ----
const wrapF = (label, inner, val) => `<div class="field"><label>${label}${val != null ? `<span class="val">${val}</span>` : ''}</label>${inner}</div>`;
function fieldHtml(f, it) {
  let v = it[f.key] ?? f.def; const k = `data-k="${f.key}"`;
  if (f.type === 'color' && f.def === '') f = { ...f, type: 'optcolor', def: '#8b5cf6' };
  if (f.type === 'text') return wrapF(f.label, `<input ${k} value="${esc(v)}">`);
  if (f.type === 'area') return wrapF(f.label, `<textarea ${k}>${esc(v)}</textarea>`);
  if (f.type === 'list') return wrapF(f.label, `<textarea ${k} data-list="1">${esc((v || []).join('\n'))}</textarea>`);
  if (f.type === 'color') return wrapF(f.label, `<input type="color" ${k} value="${v || '#ffffff'}">`);
  if (f.type === 'optcolor') return wrapF(f.label, `<label class="chk"><input type="checkbox" ${k} data-opt="1" ${v ? 'checked' : ''}> ligado</label>${v ? `<input type="color" ${k} data-optcolor="1" value="${v}" style="margin-top:6px">` : ''}`);
  if (f.type === 'range') return wrapF(f.label, `<input type="range" ${k} data-pct="${f.pct ? 1 : ''}" min="${f.min}" max="${f.max}" step="${f.step}" value="${v}">`, f.pct ? Math.round(v * 100) + '%' : v);
  if (f.type === 'number') return wrapF(f.label, `<input type="number" ${k} min="${f.min}" max="${f.max}" step="${f.step}" value="${v}">`);
  if (f.type === 'select') return wrapF(f.label, `<select ${k}>${f.options.map(([o, l]) => `<option value="${o}" ${String(v) === String(o) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`);
  return '';
}
function styleFields() {
  const s = P.captionStyle;
  return `<h3>Estilo de todas as legendas</h3>
    ${wrapF('Tamanho', `<input type="range" data-st="size" min="30" max="130" value="${s.size}">`, s.size + 'px')}
    ${wrapF('Posição na tela', `<input type="range" data-st="y" min="5" max="95" value="${Math.round(s.y * 100)}">`, Math.round(s.y * 100) + '%')}
    <div class="two">${wrapF('Cor', `<input type="color" data-st="color" value="${s.color}">`)}${wrapF('Fonte', `<select data-st="font">${H.FONTS.map((f) => `<option ${s.font === f ? 'selected' : ''}>${f}</option>`).join('')}</select>`)}</div>
    ${wrapF('Entrada', `<select data-st="anim"><option value="pop" ${s.anim === 'pop' ? 'selected' : ''}>Pop rápido</option><option value="fade" ${s.anim === 'fade' ? 'selected' : ''}>Fade</option><option value="none" ${s.anim === 'none' ? 'selected' : ''}>Nenhuma</option></select>`)}
    <div class="field"><label class="chk"><input type="checkbox" data-st="box" ${s.box ? 'checked' : ''}> caixa escura atrás</label><label class="chk"><input type="checkbox" data-st="upper" ${s.upper ? 'checked' : ''}> MAIÚSCULAS</label></div>`;
}
function renderEdit(el) {
  const it = sel && findItem(sel.coll, sel.id);
  if (!it) {
    el.innerHTML = styleFields() + `<h3>Como editar</h3><p class="hint">Clique em qualquer bloco da timeline, ou em cima do texto no vídeo, para editar. Arraste as bordas dos blocos para esticar. Textos e motion se arrastam direto no vídeo.</p>
      <p class="hint"><span class="kbd">Espaço</span> toca · <span class="kbd">←</span><span class="kbd">→</span> quadro a quadro (<span class="kbd">Shift</span> 1s) · <span class="kbd">I</span><span class="kbd">O</span> marcam trecho · <span class="kbd">X</span> corta · <span class="kbd">N</span> legenda · <span class="kbd">T</span> texto · <span class="kbd">Delete</span> apaga · <span class="kbd">Ctrl+Z</span> desfaz</p>` + GUIDE;
    bindStyle(el); return;
  }
  const coll = sel.coll; const fields = H.schema(coll, it);
  const tag = coll === 'motions' ? (H.presets[it.preset]?.label || 'Motion') : KIND_NAME[coll];
  let html = `<div class="titlebar"><b>${esc(tag)}</b><span class="tag">${fmt(it.start)} → ${fmt(it.end)}</span></div>`;
  if (coll === 'motions') html += `<p class="hint" style="margin:-4px 0 10px">${esc(H.presets[it.preset]?.desc || '')}</p>`;
  if (coll === 'brolls' && it.kind === 'pending') html += `<div class="entry"><div class="lbl">⏳ Aguardando o Claude gerar</div><div class="hint">${esc(it.gen === 'imagem' ? 'Imagem' : 'Vídeo')} · ${esc(it.prompt)}</div></div>`;
  if (coll === 'cuts') html += `<p class="hint">Este trecho não aparece no vídeo final. Para devolver, use o botão abaixo.</p>`;
  html += fields.map((f) => fieldHtml(f, it)).join('');
  html += `<div class="two">${wrapF('Início (s)', `<input type="number" data-t="start" step="0.05" value="${it.start.toFixed(2)}">`)}${wrapF('Fim (s)', `<input type="number" data-t="end" step="0.05" value="${it.end.toFixed(2)}">`)}</div>
    <div class="row-actions">${coll === 'captions' ? '<button id="split">Dividir no cursor</button>' : ''}${coll !== 'cuts' ? '<button id="dup">Duplicar</button>' : ''}<button id="del" class="danger">${coll === 'cuts' ? 'Devolver trecho' : 'Excluir'}</button></div>`;
  if (coll === 'captions') html += styleFields();
  el.innerHTML = html;
  el.oninput = (e) => {
    const t = e.target;
    if (t.dataset.t) { it[t.dataset.t] = t.dataset.t === 'start' ? clamp(+t.value, 0, it.end - 0.1) : clamp(+t.value, it.start + 0.1, P.duration); commit(); renderTimeline(); rebuildScene(); return; }
    const k = t.dataset.k; if (!k) return; const f = fields.find((x) => x.key === k); if (!f) return;
    if (t.dataset.list) it[k] = t.value.split('\n').map((s) => s.trim()).filter(Boolean);
    else if (t.dataset.opt) { it[k] = t.checked ? (f.def || '#000000') : ''; commit(null, true); renderAll(); return; }
    else if (f.type === 'range' || f.type === 'number') { it[k] = +t.value; const v = t.parentElement.querySelector('.val'); if (v) v.textContent = f.pct ? Math.round(t.value * 100) + '%' : t.value; }
    else it[k] = t.value;
    commit(); renderTimeline(); rebuildScene();
  };
  el.onchange = (e) => { const t = e.target; if (t.tagName === 'SELECT' && t.dataset.k) { it[t.dataset.k] = t.value; commit(null, true); renderAll(); } };
  if ($('#split')) $('#split').onclick = splitCaption; if ($('#dup')) $('#dup').onclick = dupSel; $('#del').onclick = deleteSel;
  bindStyle(el, true);
}
function bindStyle(el, keep) {
  const prevInput = el.oninput, prevChange = el.onchange;
  el.oninput = (e) => {
    const k = e.target.dataset.st; if (!k) return prevInput && prevInput(e);
    const t = e.target; P.captionStyle[k] = t.type === 'checkbox' ? t.checked : k === 'size' ? +t.value : k === 'y' ? +t.value / 100 : t.value;
    const v = t.parentElement.querySelector('.val'); if (v) v.textContent = k === 'size' ? t.value + 'px' : k === 'y' ? t.value + '%' : ''; commit(); rebuildScene();
  };
  el.onchange = (e) => { if (e.target.dataset.st && e.target.tagName === 'SELECT') { P.captionStyle[e.target.dataset.st] = e.target.value; commit(null, true); rebuildScene(); } else if (prevChange) prevChange(e); };
}

// ---- aba Mudanças ----
const ago = (ts) => { const s = Math.round((Date.now() - ts) / 1000); return s < 60 ? 'agora' : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.round(s / 3600)} h`; };
function renderChanges(el) {
  const list = [...S.history].reverse(); const unseen = list.filter((e) => e.who === 'claude' && !e.seen && !e.undone).length;
  el.innerHTML = (unseen ? `<div class="row-actions" style="margin:0 0 10px"><button id="seenAll">Marcar tudo como visto (${unseen})</button></div>` : '') +
    (list.length ? list.map((e) => `<div class="entry ${e.who === 'claude' && !e.seen && !e.undone ? 'fresh' : ''} ${e.undone ? 'undone' : ''}" data-id="${e.id}">
      <div class="top"><span class="who ${e.who}">${e.who === 'claude' ? 'Claude' : 'Você'}</span><span class="ago">${ago(e.ts)}</span></div><div class="lbl">${esc(e.label)}</div>
      <div class="btns">${e.changes.some((c) => c.op !== 'remove' && c.coll !== 'captionStyle' && c.coll !== 'moldura') ? '<button data-act="see">Ver</button>' : ''}${e.who === 'claude' && !e.seen && !e.undone ? '<button data-act="ok">Ok, gostei</button>' : ''}${!e.undone ? '<button data-act="undo" class="danger">Desfazer</button>' : ''}</div></div>`).join('')
      : '<div class="empty">Nenhuma mudança ainda.<br>Quando o Claude editar, aparece aqui, destacado.</div>');
  const sa = $('#seenAll'); if (sa) sa.onclick = async () => { await api('/api/seen', {}); load(); };
  el.querySelectorAll('.entry button').forEach((b) => (b.onclick = async () => {
    const id = b.closest('.entry').dataset.id; const e = S.history.find((x) => x.id === id);
    if (b.dataset.act === 'ok') { await api('/api/seen', { id }); load(); } if (b.dataset.act === 'undo') { await api('/api/undo', { id }); load(); } if (b.dataset.act === 'see') seeEntry(e);
  }));
}
function seeEntry(e) {
  const c = e.changes.find((x) => x.op !== 'remove' && x.coll !== 'captionStyle' && x.coll !== 'moldura'); if (!c) return; const it = findItem(c.coll, c.id); if (!it) return;
  sel = { coll: c.coll, id: c.id }; seek(it.start + 0.01); $('#scroller').scrollLeft = Math.max(0, it.start * pps - 80); renderAll();
}

// ---- aba Claude ----
const QUICK = ['Corta os respiros', 'Revisa o texto das legendas', 'Sugere onde entra B-roll', 'Deixa o ritmo mais dinâmico', 'Bota um título de abertura'];
function renderAsk(el) {
  const t = video.currentTime; const it = sel && findItem(sel.coll, sel.id);
  const ctx = it ? `${KIND_NAME[sel.coll].toLowerCase()} "${String(itemLabel(sel.coll, it)).slice(0, 30)}"` : null; const had = $('#askText') ? $('#askText').value : '';
  el.innerHTML = `<h3>Pedir uma alteração</h3>
    <div class="field"><textarea id="askText" placeholder="Descreva o que quer. Ex.: deixa essa legenda mais curta / corta esse respiro maior / bota um título aqui…">${esc(had)}</textarea></div>
    <div class="chips">${QUICK.map((q) => `<button data-q="${esc(q)}">${esc(q)}</button>`).join('')}</div>
    <p class="hint">O Claude recebe junto o ponto do vídeo (<b>${fmt(t)}</b>)${ctx ? ` e o item selecionado (<b>${esc(ctx)}</b>)` : ''}.</p>
    <div class="row-actions"><button id="askSend" class="primary">Enviar ao Claude</button></div>
    <h3>Pedidos</h3>` + (S.pedidos.length ? [...S.pedidos].reverse().map((p) => `<div class="pedido"><small>${p.tipo === 'broll' ? '✨ B-roll · ' : ''}${fmt(p.tempo || 0)} · <span class="st-${p.status}">${p.status}</span></small><div>${esc(p.texto)}</div></div>`).join('') : '<div class="empty">Nenhum pedido enviado.</div>');
  el.querySelectorAll('[data-q]').forEach((b) => (b.onclick = () => { $('#askText').value = b.dataset.q; $('#askText').focus(); }));
  $('#askSend').onclick = async () => { const texto = $('#askText').value.trim(); if (!texto) return; await api('/api/pedido', { texto, tempo: video.currentTime, selecionado: ctx }); $('#askText').value = ''; load(); flash('Pedido enviado. O Claude vai ver e responder aqui.'); };
}

// ---------- avisos ----------
function flash(msg) { const d = document.createElement('div'); d.className = 'toast neutral'; d.innerHTML = msg; $('#toasts').appendChild(d); setTimeout(() => d.remove(), 4500); }
function toast(e) {
  const d = document.createElement('div'); d.className = 'toast';
  d.innerHTML = `<b>Claude</b> · ${esc(e.label)}<div class="btns"><button data-a="see">Ver</button><button data-a="ok">Ok</button><button data-a="undo" class="danger">Desfazer</button></div>`;
  d.querySelector('[data-a=see]').onclick = () => seeEntry(e);
  d.querySelector('[data-a=ok]').onclick = async () => { await api('/api/seen', { id: e.id }); d.remove(); load(); };
  d.querySelector('[data-a=undo]').onclick = async () => { await api('/api/undo', { id: e.id }); d.remove(); load(); };
  $('#toasts').appendChild(d); setTimeout(() => d.remove(), 12000);
}

// ---------- exportar ----------
function updateExportBtn() { const j = S.job; const b = $('#btnExport'); if (j.state === 'running') { b.textContent = `Exportando… ${j.pct}%`; b.disabled = true; } else { b.disabled = false; b.textContent = 'Exportar ▾'; } }
$('#btnExport').onclick = (e) => { e.stopPropagation(); $('#exportMenu').hidden = !$('#exportMenu').hidden; };
document.addEventListener('click', () => ($('#exportMenu').hidden = true));
$('#exportMenu').querySelectorAll('button').forEach((b) => (b.onclick = async () => {
  const m = b.dataset.m; S.job = await api('/api/export', m === 'rapido' ? { modo: 'rapido' } : { modo: 'motion', qualidade: m }); updateExportBtn();
  const poll = setInterval(async () => {
    S.job = await api('/api/export'); updateExportBtn();
    if (S.job.state === 'done') { clearInterval(poll); const d = document.createElement('div'); d.className = 'toast'; d.innerHTML = `<b>Vídeo pronto</b><br><a style="color:#a78bfa" href="/${S.job.file}" target="_blank">Abrir ${esc(S.job.file)}</a>${(S.job.warnings || []).map((w) => `<br><small style="color:#fbbf24">⚠ ${esc(w)}</small>`).join('')}<br><small style="color:#8b93a5">Também está na pasta export do projeto.</small>`; $('#toasts').appendChild(d); }
    if (S.job.state === 'error') { clearInterval(poll); flash('Erro ao exportar:<br><small>' + esc(S.job.error) + '</small>'); }
  }, 1000);
}));

// ---------- controles gerais ----------
$('#btnPlay').onclick = togglePlay;
$('#zoom').oninput = (e) => { pps = +e.target.value; renderTimeline(); };
$('#btnMarkIn').onclick = () => { markIn = video.currentTime; if (markOut != null && markOut <= markIn) markOut = null; renderTimeline(); };
$('#btnMarkOut').onclick = () => { markOut = video.currentTime; renderTimeline(); };
$('#btnCutRange').onclick = cutRange;
async function undoLast() { const e = [...S.history].reverse().find((x) => !x.undone); if (e) { await api('/api/undo', { id: e.id }); load(); } }
$('#btnUndo').onclick = undoLast;
$('#scroller').addEventListener('wheel', (e) => { if (e.ctrlKey) { e.preventDefault(); pps = clamp(pps * (e.deltaY < 0 ? 1.15 : 0.87), 10, 240); $('#zoom').value = pps; renderTimeline(); } }, { passive: false });
window.addEventListener('keydown', (e) => {
  const ae = document.activeElement; const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(ae.tagName) && ae.type !== 'range' && ae.type !== 'checkbox';
  if (typing) { if (e.key === 'Escape') ae.blur(); return; }
  const k = e.key.toLowerCase();
  if (k === ' ') { e.preventDefault(); togglePlay(); }
  else if (k === 'arrowleft') { e.preventDefault(); seek(video.currentTime - (e.shiftKey ? 1 : 1 / 30)); }
  else if (k === 'arrowright') { e.preventDefault(); seek(video.currentTime + (e.shiftKey ? 1 : 1 / 30)); }
  else if (k === 'i') { markIn = video.currentTime; if (markOut != null && markOut <= markIn) markOut = null; renderTimeline(); }
  else if (k === 'o') { markOut = video.currentTime; renderTimeline(); }
  else if (k === 'x') cutRange(); else if (k === 'n') addCaption(); else if (k === 't') addOverlay();
  else if (k === 'delete' || k === 'backspace') deleteSel();
  else if (k === 'z' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); undoLast(); }
});
video.addEventListener('loadedmetadata', () => applyScene(video.currentTime));
video.addEventListener('seeked', () => { updatePlayhead(); applyScene(video.currentTime); });
video.addEventListener('pause', () => applyScene(video.currentTime));
// arrastar arquivo para cima do vídeo
const stage = $('#stage');
['dragenter', 'dragover'].forEach((ev) => stage.addEventListener(ev, (e) => { e.preventDefault(); stage.classList.add('drop'); }));
['dragleave', 'drop'].forEach((ev) => stage.addEventListener(ev, (e) => { e.preventDefault(); stage.classList.remove('drop'); }));
stage.addEventListener('drop', async (e) => {
  const at = video.currentTime; let off = 0;
  for (const f of e.dataTransfer.files) { await upload(f); await loadLib(); const lf = lib.find((x) => x.name === f.name.replace(/[^\w.\- ]/g, '_')); if (lf) { await insertFromLib(lf, at + off); off += 0.1; } }
});

const es = new EventSource('/events');
es.onmessage = (m) => { const d = JSON.parse(m.data); if (d.type === 'project') load(); $('#liveflag').classList.remove('off'); };
es.onerror = () => $('#liveflag').classList.add('off');

await load(true);
requestAnimationFrame(frame);
setInterval(() => { if (tab === 'changes') renderPanel(); }, 30000);
