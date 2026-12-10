// Cena do vídeo: UMA definição só, usada pelo painel (preview) e pelo HyperFrames (render final).
// Tudo que aparece por cima do vídeo (legendas, textos, motion, B-roll, áudio) nasce daqui,
// então o que você vê no painel é exatamente o que sai no vídeo.
(function (g) {
  const FONTS = ['Inter', 'Montserrat', 'Poppins', 'Anton', 'Bebas Neue', 'Instrument Serif', 'Arial'];

  // ---------- Moldura: onde o vídeo base fica ----------
  // "cheio" = vídeo ocupa a tela toda (padrão). "cartao" = fundo liso e o apresentador num cartão arredondado
  // (molde dos reels de tutorial: título de capítulo no topo, print no meio, apresentador embaixo).
  const MOLDURA_PADRAO = { tipo: 'cartao', fundo: '#F3EEE6', x: 0.5, y: 0.585, w: 0.86, h: 0.395, raio: 44, foco: 40 };
  function videoBox(P, k = 1) {
    const m = P.moldura;
    if (!m || m.tipo !== 'cartao') return { bg: '#000', css: 'position:absolute;left:0;top:0;width:100%;height:100%;object-fit:cover;' };
    const d = { ...MOLDURA_PADRAO, ...m };
    return {
      bg: d.fundo,
      css: `position:absolute;left:${((d.x - d.w / 2) * 100).toFixed(3)}%;top:${(d.y * 100).toFixed(3)}%;width:${(d.w * 100).toFixed(3)}%;height:${(d.h * 100).toFixed(3)}%;object-fit:cover;object-position:50% ${d.foco}%;border-radius:${(d.raio * k).toFixed(1)}px;`,
    };
  }
  const ANIM_IN = [['none', 'Nenhuma'], ['fade', 'Aparecer (fade)'], ['pop', 'Pop (cresce)'], ['slide-up', 'Subir'], ['slide-left', 'Entrar pela esquerda']];
  const ANIM_OUT = [['none', 'Some seco'], ['fade', 'Some suave (fade)']];
  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const stroke = (s, on = true) => (on ? `-webkit-text-stroke:${(s * 0.12).toFixed(1)}px #000;paint-order:stroke fill;text-shadow:0 ${(s * 0.06).toFixed(1)}px ${(s * 0.15).toFixed(1)}px rgba(0,0,0,.45);` : '');

  function animIn(tl, el, kind, t0, d = 0.35) {
    if (!el || !kind || kind === 'none') return;
    if (kind === 'fade') tl.from(el, { opacity: 0, duration: d, ease: 'power2.out' }, t0);
    else if (kind === 'pop') tl.from(el, { scale: 0.6, opacity: 0, duration: d, ease: 'back.out(1.8)' }, t0);
    else if (kind === 'slide-up') tl.from(el, { y: 70, opacity: 0, duration: d, ease: 'power3.out' }, t0);
    else if (kind === 'slide-left') tl.from(el, { x: -160, opacity: 0, duration: d, ease: 'power3.out' }, t0);
  }
  function animOut(tl, el, kind, tEnd, d = 0.25) { if (el && kind && kind !== 'none') tl.to(el, { opacity: 0, duration: d, ease: 'power1.in' }, Math.max(0, tEnd - d)); }

  // ---------- Presets de motion (cada um é totalmente editável) ----------
  const F = {
    cor: (k, l, d) => ({ key: k, label: l, type: 'color', def: d }),
    txt: (k, l, d) => ({ key: k, label: l, type: 'text', def: d }),
    list: (k, l, d) => ({ key: k, label: l + ' (um por linha)', type: 'list', def: d }),
    num: (k, l, d, min, max, step = 1) => ({ key: k, label: l, type: 'range', def: d, min, max, step }),
    sel: (k, l, d, options) => ({ key: k, label: l, type: 'select', def: d, options }),
  };
  const fontSel = F.sel('fonte', 'Fonte', 'Inter', FONTS.map((f) => [f, f]));

  const presets = {
    capitulo: {
      label: 'Título de capítulo', icon: 'Aa/𝑎', dur: 4,
      desc: 'Título de 2 linhas no topo: a 1ª em letra forte, a 2ª em itálico com pílula ou sublinhado desenhado. Muda a cada etapa do vídeo.',
      fields: [F.txt('linha1', 'Linha 1', 'Seu Claude de profissional'), F.txt('linha2', 'Linha 2 (destaque)', 'em menos de 10 minutos'),
        F.sel('estilo', 'Destaque da linha 2', 'pilula', [['pilula', 'Pílula colorida'], ['sublinhado', 'Sublinhado desenhado'], ['nenhum', 'Só itálico']]),
        F.cor('cor', 'Cor do destaque', '#E8692E'), F.cor('corTexto', 'Cor do texto', '#141414'), F.num('tamanho', 'Tamanho', 66, 36, 120), fontSel],
      defaults: { x: 0.5, y: 0.1 },
      build(el, it, tl, t0, d) {
        const s = it.tamanho; const W = it.W || 1080; const pil = it.estilo === 'pilula'; const sub = it.estilo === 'sublinhado';
        el.innerHTML = `<div class="a" style="display:flex;flex-direction:column;align-items:center;text-align:center;width:max-content;max-width:${W * 0.92}px">
          <div class="l1" style="font-family:'${it.fonte}',Arial,sans-serif;font-size:${s}px;font-weight:800;letter-spacing:-.02em;line-height:1.08;color:${it.corTexto}">${esc(it.linha1)}</div>
          ${it.linha2 ? `<div class="l2" style="position:relative;margin-top:${s * 0.12}px;font-family:'Instrument Serif',Georgia,serif;font-style:italic;font-size:${s * 1.2}px;line-height:1.05;color:${pil ? '#fff' : it.corTexto};${pil ? `background:${it.cor};padding:.04em .38em .1em;border-radius:.22em;` : ''}">${esc(it.linha2)}${sub ? `<svg class="u" viewBox="0 0 300 20" preserveAspectRatio="none" style="position:absolute;left:-2%;bottom:-${s * 0.16}px;width:104%;height:${s * 0.3}px;overflow:visible"><path d="M4 13 C 70 5, 150 4, 296 9" fill="none" stroke="${it.cor}" stroke-width="7" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/></svg>` : ''}</div>` : ''}</div>`;
        tl.from(el.querySelector('.l1'), { y: 36, opacity: 0, duration: 0.45, ease: 'power3.out' }, t0);
        const l2 = el.querySelector('.l2');
        if (l2) tl.from(l2, pil ? { scale: 0.7, opacity: 0, duration: 0.45, ease: 'back.out(1.8)' } : { y: 24, opacity: 0, duration: 0.45, ease: 'power3.out' }, t0 + 0.18);
        const u = el.querySelector('.u path'); if (u) tl.to(u, { strokeDashoffset: 0, duration: 0.5, ease: 'power2.inOut' }, t0 + 0.55);
        animOut(tl, el.querySelector('.a'), 'fade', t0 + d);
      },
    },
    botoes: {
      label: 'Botões em sequência', icon: '▭▭▭', dur: 3.5,
      desc: 'Título pequeno e botões que pulam um depois do outro (ex.: ROSTO · VOZ · JEITO).',
      fields: [F.txt('titulo', 'Título', 'A IA já faz por ti'), F.list('itens', 'Botões', ['ROSTO', 'VOZ', 'JEITO']), F.cor('cor', 'Cor dos botões', '#8b5cf6'), F.cor('corTexto', 'Cor do texto', '#ffffff'), F.num('tamanho', 'Tamanho', 64, 30, 120), fontSel],
      defaults: { x: 0.5, y: 0.22 },
      build(el, it, tl, t0, d) {
        const s = it.tamanho;
        el.innerHTML = `<div class="a" style="display:flex;flex-direction:column;align-items:center;gap:${s * 0.4}px;font-family:'${it.fonte}',Arial,sans-serif">
          <div class="t" style="font-size:${s * 0.7}px;font-weight:700;color:#fff;${stroke(s * 0.7)}">${esc(it.titulo)}</div>
          <div style="display:flex;gap:${s * 0.28}px;flex-wrap:wrap;justify-content:center;max-width:${(it.W || 1080) * 0.9}px">${(it.itens || []).map((i) => `<span class="c" style="background:${it.cor};color:${it.corTexto};font-size:${s}px;font-weight:800;padding:.26em .75em;border-radius:.28em;box-shadow:0 6px 20px rgba(0,0,0,.35)">${esc(i)}</span>`).join('')}</div></div>`;
        tl.from(el.querySelector('.t'), { y: 30, opacity: 0, duration: 0.4, ease: 'power3.out' }, t0 + 0.05);
        tl.from(el.querySelectorAll('.c'), { scale: 0.3, opacity: 0, y: 40, duration: 0.45, ease: 'back.out(2)', stagger: 0.18 }, t0 + 0.4);
        animOut(tl, el.querySelector('.a'), 'fade', t0 + d);
      },
    },
    titulo: {
      label: 'Título animado', icon: 'Aa', dur: 3,
      desc: 'Frase grande com entrada animada: pop, subir, fade ou palavra por palavra.',
      fields: [F.txt('texto', 'Texto', 'Título aqui'), F.num('tamanho', 'Tamanho', 96, 40, 200), F.cor('cor', 'Cor do texto', '#ffffff'), F.cor('fundo', 'Cor do fundo (caixa)', ''), F.sel('anim', 'Entrada', 'palavras', [['palavras', 'Palavra por palavra'], ['pop', 'Pop'], ['slide-up', 'Subir'], ['fade', 'Fade']]), fontSel],
      defaults: { x: 0.5, y: 0.5 },
      build(el, it, tl, t0, d) {
        const s = it.tamanho;
        el.innerHTML = `<div class="a" style="font-family:'${it.fonte}',Arial,sans-serif;font-size:${s}px;font-weight:800;line-height:1.1;text-align:center;color:${it.cor};width:max-content;max-width:${(it.W || 1080) * 0.86}px;${it.fundo ? `background:${it.fundo};padding:.25em .5em;border-radius:.2em;` : stroke(s)}">${String(it.texto).split(/\s+/).map((w) => `<span class="w" style="display:inline-block;margin:0 .12em">${esc(w)}</span>`).join(' ')}</div>`;
        if (it.anim === 'palavras') tl.from(el.querySelectorAll('.w'), { y: 50, opacity: 0, duration: 0.4, ease: 'power3.out', stagger: 0.12 }, t0);
        else animIn(tl, el.querySelector('.a'), it.anim, t0, 0.4);
        animOut(tl, el.querySelector('.a'), 'fade', t0 + d);
      },
    },
    terco: {
      label: 'Identificação (nome e cargo)', icon: '▍Nome', dur: 4,
      desc: 'Tarja de apresentação: nome grande, cargo embaixo, barra colorida ao lado.',
      fields: [F.txt('nome', 'Nome', 'Nome Sobrenome'), F.txt('cargo', 'Cargo / frase', 'CEO da Filara'), F.cor('cor', 'Cor de destaque', '#8b5cf6'), F.num('tamanho', 'Tamanho', 56, 30, 100), fontSel],
      defaults: { x: 0.5, y: 0.82 },
      build(el, it, tl, t0, d) {
        const s = it.tamanho;
        el.innerHTML = `<div class="a" style="display:flex;align-items:stretch;gap:${s * 0.3}px;font-family:'${it.fonte}',Arial,sans-serif;background:rgba(10,10,14,.82);padding:${s * 0.3}px ${s * 0.5}px ${s * 0.3}px ${s * 0.3}px;border-radius:${s * 0.15}px;color:#fff">
          <div class="b" style="width:${s * 0.12}px;background:${it.cor};border-radius:4px"></div>
          <div><div style="font-size:${s}px;font-weight:800;line-height:1.1">${esc(it.nome)}</div><div style="font-size:${s * 0.62}px;opacity:.85;margin-top:.15em">${esc(it.cargo)}</div></div></div>`;
        tl.from(el.querySelector('.a'), { x: -200, opacity: 0, duration: 0.5, ease: 'power3.out' }, t0);
        tl.from(el.querySelector('.b'), { scaleY: 0, transformOrigin: 'top', duration: 0.4, ease: 'power2.out' }, t0 + 0.25);
        animOut(tl, el.querySelector('.a'), 'fade', t0 + d);
      },
    },
    lista: {
      label: 'Lista que aparece item a item', icon: '✓ ✓ ✓', dur: 5,
      desc: 'Título e itens com check, entrando um por vez. Bom para benefícios e passos.',
      fields: [F.txt('titulo', 'Título', 'O que você ganha'), F.list('itens', 'Itens', ['Mais tempo', 'Mais clientes', 'Menos retrabalho']), F.cor('cor', 'Cor do check', '#34d399'), F.num('tamanho', 'Tamanho', 56, 30, 100), fontSel],
      defaults: { x: 0.5, y: 0.45 },
      build(el, it, tl, t0, d) {
        const s = it.tamanho;
        el.innerHTML = `<div class="a" style="font-family:'${it.fonte}',Arial,sans-serif;color:#fff;background:rgba(10,10,14,.8);padding:${s * 0.5}px ${s * 0.7}px;border-radius:${s * 0.3}px;width:max-content;max-width:${(it.W || 1080) * 0.88}px">
          <div class="t" style="font-size:${s * 0.8}px;font-weight:800;margin-bottom:${s * 0.35}px">${esc(it.titulo)}</div>
          ${(it.itens || []).map((i) => `<div class="r" style="display:flex;align-items:center;gap:${s * 0.3}px;font-size:${s}px;font-weight:700;margin-top:${s * 0.2}px"><span style="flex:none;width:${s * 0.8}px;height:${s * 0.8}px;border-radius:50%;background:${it.cor};color:#06281c;display:flex;align-items:center;justify-content:center;font-size:${s * 0.55}px">✓</span><span>${esc(i)}</span></div>`).join('')}</div>`;
        tl.from(el.querySelector('.t'), { y: 24, opacity: 0, duration: 0.35, ease: 'power3.out' }, t0);
        tl.from(el.querySelectorAll('.r'), { x: -60, opacity: 0, duration: 0.4, ease: 'power3.out', stagger: 0.35 }, t0 + 0.4);
        animOut(tl, el.querySelector('.a'), 'fade', t0 + d);
      },
    },
    numero: {
      label: 'Número que conta', icon: '123', dur: 3.5,
      desc: 'Número grande contando de um valor a outro (ex.: 0 a 10.000) com legenda embaixo.',
      fields: [F.num('de', 'Começa em', 0, 0, 100000), F.num('ate', 'Termina em', 100, 0, 1000000), F.txt('prefixo', 'Antes (ex.: R$)', ''), F.txt('sufixo', 'Depois (ex.: %)', ''), F.txt('rotulo', 'Legenda', 'de crescimento'), F.cor('cor', 'Cor do número', '#fbbf24'), F.num('tamanho', 'Tamanho', 200, 80, 360, 5), fontSel],
      defaults: { x: 0.5, y: 0.4 },
      build(el, it, tl, t0, d) {
        const s = it.tamanho; const fmtN = (v) => `${it.prefixo || ''}${Math.round(v).toLocaleString('pt-BR')}${it.sufixo || ''}`;
        el.innerHTML = `<div class="a" style="font-family:'${it.fonte}',Arial,sans-serif;text-align:center;color:#fff"><div class="n" style="font-size:${s}px;font-weight:800;line-height:1;color:${it.cor};${stroke(s)}">${esc(fmtN(it.de))}</div><div class="l" style="font-size:${s * 0.26}px;font-weight:700;margin-top:.2em;${stroke(s * 0.26)}">${esc(it.rotulo)}</div></div>`;
        const n = el.querySelector('.n'); const o = { v: +it.de };
        tl.from(el.querySelector('.a'), { scale: 0.7, opacity: 0, duration: 0.4, ease: 'back.out(1.6)' }, t0);
        tl.to(o, { v: +it.ate, duration: Math.min(1.8, Math.max(0.6, d - 0.8)), ease: 'power2.out', onUpdate() { n.textContent = fmtN(o.v); } }, t0 + 0.25);
        animOut(tl, el.querySelector('.a'), 'fade', t0 + d);
      },
    },
    selo: {
      label: 'Selo / etiqueta', icon: '● 100%', dur: 3,
      desc: 'Etiqueta curta que pula na tela (ex.: "100% IA", "NOVO").',
      fields: [F.txt('texto', 'Texto', '100% IA'), F.cor('cor', 'Cor de fundo', '#8b5cf6'), F.cor('corTexto', 'Cor do texto', '#ffffff'), F.num('tamanho', 'Tamanho', 56, 28, 120), fontSel],
      defaults: { x: 0.5, y: 0.1 },
      build(el, it, tl, t0, d) {
        const s = it.tamanho;
        el.innerHTML = `<div class="a" style="font-family:'${it.fonte}',Arial,sans-serif;font-size:${s}px;font-weight:800;background:${it.cor};color:${it.corTexto};padding:.25em .8em;border-radius:99px;box-shadow:0 6px 20px rgba(0,0,0,.35);white-space:nowrap">${esc(it.texto)}</div>`;
        tl.from(el.querySelector('.a'), { scale: 0, rotate: -8, duration: 0.45, ease: 'back.out(2.2)' }, t0);
        animOut(tl, el.querySelector('.a'), 'fade', t0 + d);
      },
    },
  };

  // ---------- Esquema de campos para o painel (o que dá pra editar em cada coisa) ----------
  const POS = [{ key: 'x', label: 'Posição horizontal', type: 'range', min: 0, max: 1, step: 0.01, pct: true }, { key: 'y', label: 'Posição vertical', type: 'range', min: 0, max: 1, step: 0.01, pct: true }];
  function schema(coll, it) {
    if (coll === 'captions') return [{ key: 'text', label: 'Texto da legenda', type: 'area' }];
    if (coll === 'overlays') return [
      { key: 'text', label: 'Texto', type: 'area' }, F.num('size', 'Tamanho', 80, 30, 220), F.cor('color', 'Cor do texto', '#ffffff'),
      { key: 'bg', label: 'Caixa de fundo', type: 'optcolor', def: '#000000' }, F.sel('font', 'Fonte', 'Inter', FONTS.map((f) => [f, f])),
      F.sel('anim', 'Entrada', 'pop', ANIM_IN), F.sel('animOut', 'Saída', 'fade', ANIM_OUT), ...POS];
    if (coll === 'motions') { const p = presets[it.preset]; return p ? [...p.fields, ...POS] : POS; }
    if (coll === 'brolls') return [
      F.sel('mode', 'Como aparece', 'full', [['full', 'Tela cheia'], ['pip', 'Janela (sobre o vídeo)']]),
      ...(it.mode === 'pip' ? [F.num('w', 'Largura da janela', 0.6, 0.2, 1, 0.01), ...POS] : []),
      F.sel('zoom', 'Movimento de câmera', 'none', [['none', 'Parado'], ['in', 'Aproxima devagar'], ['out', 'Afasta devagar']]),
      ...(it.kind === 'video' ? [F.num('mediaStart', 'Começar o clipe em (s)', 0, 0, 600, 0.1), F.num('volume', 'Volume do B-roll', 0, 0, 1, 0.05)] : [])];
    if (coll === 'audios') return [F.sel('akind', 'Tipo', 'music', [['music', 'Música'], ['sfx', 'Efeito sonoro']]), F.num('volume', 'Volume', 0.25, 0, 1, 0.05), F.num('mediaStart', 'Começar o áudio em (s)', 0, 0, 3600, 0.1), F.num('fadeOut', 'Sumir suave no final (s)', 0.5, 0, 5, 0.1)];
    return [];
  }

  function newMotion(preset, start, dur) {
    const p = presets[preset]; const it = { id: Math.random().toString(36).slice(2, 10), preset, start, end: +(start + (dur || p.dur)).toFixed(2), x: p.defaults.x, y: p.defaults.y };
    p.fields.forEach((f) => { it[f.key] = Array.isArray(f.def) ? [...f.def] : f.def; });
    return it;
  }

  // ---------- Montagem: cria tudo dentro de `root` (um canvas W×H) e registra animações em `tl` ----------
  function mount(root, P, gsap, tl, opts) {
    opts = opts || {}; const W = P.width, H = P.height; const out = []; const panel = opts.mode === 'panel';
    const mk = (coll, it, track) => {
      const w = document.createElement('div');
      w.className = 'clip hf-item'; w.id = `${coll}-${it.id}`;
      w.setAttribute('data-start', it.start); w.setAttribute('data-duration', +(it.end - it.start).toFixed(3)); w.setAttribute('data-track-index', track);
      w.style.cssText = `position:absolute;left:0;top:0;width:${W}px;height:${H}px;pointer-events:none;`;
      root.appendChild(w); out.push({ coll, id: it.id, el: w, start: it.start, end: it.end }); return w;
    };
    const pos = (w, coll, it, x, y) => {
      const p = document.createElement('div'); p.className = 'hf-pos'; p.dataset.coll = coll; p.dataset.id = it.id;
      p.style.cssText = `position:absolute;left:${x * W}px;top:${y * H}px;transform:translate(-50%,-50%);${panel ? 'pointer-events:auto;cursor:move;' : ''}`; w.appendChild(p); return p;
    };

    // B-roll (embaixo de tudo) — mídia é o próprio clip, como o HyperFrames exige
    (P.brolls || []).forEach((it) => {
      const dur = +(it.end - it.start).toFixed(3);
      if (it.kind === 'pending' || !it.src) {
        if (!panel) return;
        const w = mk('brolls', it, 10); const p = document.createElement('div');
        p.style.cssText = `position:absolute;inset:0;background:#1a1330;display:flex;align-items:center;justify-content:center;color:#c4b5fd;font:600 ${W * 0.045}px Arial;text-align:center;padding:${W * 0.1}px`; p.textContent = `B-roll sendo gerado…\n${it.prompt || ''}`; p.style.whiteSpace = 'pre-wrap'; w.appendChild(p); return;
      }
      const isV = it.kind === 'video'; const el = document.createElement(isV ? 'video' : 'img');
      el.id = `br-${it.id}`; el.className = 'clip'; el.src = it.src;
      el.setAttribute('data-start', it.start); el.setAttribute('data-duration', dur); el.setAttribute('data-track-index', 10);
      if (isV) { el.setAttribute('data-media-start', it.mediaStart || 0); el.setAttribute('data-volume', it.volume ?? 0); el.setAttribute('data-has-audio', 'true'); el.playsInline = true; el.muted = panel; el.preload = 'auto'; }
      const full = it.mode !== 'pip';
      const sombra = P.moldura && P.moldura.tipo === 'cartao' ? '0 10px 36px rgba(60,40,20,.18),0 0 0 1px rgba(0,0,0,.06)' : '0 10px 40px rgba(0,0,0,.5)';
      el.style.cssText = full ? `position:absolute;left:0;top:0;width:${W}px;height:${H}px;object-fit:cover;` : `position:absolute;left:${(it.x ?? 0.5) * W - ((it.w ?? 0.6) * W) / 2}px;top:${(it.y ?? 0.5) * H}px;width:${(it.w ?? 0.6) * W}px;transform:translateY(-50%);border-radius:${W * 0.03}px;box-shadow:${sombra};`;
      // forma=circulo: "bolinha" (ex.: o próprio clone no canto, modelo 3B). Quadrado com cantos 50%, recorte no rosto.
      if (!full && it.forma === 'circulo') {
        const d = (it.w ?? 0.3) * W;
        el.style.height = `${d}px`; el.style.objectFit = 'cover'; el.style.objectPosition = `50% ${it.focoY ?? 22}%`;
        el.style.borderRadius = '50%'; el.style.border = `${W * 0.008}px solid ${it.borda || '#8b5cf6'}`; el.style.boxSizing = 'border-box';
      }
      root.appendChild(el); out.push({ coll: 'brolls', id: it.id, el, start: it.start, end: it.end, media: isV ? el : null, mediaStart: it.mediaStart || 0 });
      if (it.zoom === 'in') tl.fromTo(el, { scale: 1 }, { scale: 1.12, duration: dur, ease: 'none' }, it.start);
      if (it.zoom === 'out') tl.fromTo(el, { scale: 1.12 }, { scale: 1, duration: dur, ease: 'none' }, it.start);
      // Entrada/saída suave (segundos). Ex.: cartão final que entra dissolvendo por cima do vídeo.
      if (it.fadeIn > 0) tl.fromTo(el, { opacity: 0 }, { opacity: 1, duration: Math.min(it.fadeIn, dur), ease: 'power1.out' }, it.start);
      if (it.fadeOut > 0) tl.to(el, { opacity: 0, duration: Math.min(it.fadeOut, dur), ease: 'power1.in' }, it.end - Math.min(it.fadeOut, dur));
    });

    // Motion (presets)
    (P.motions || []).forEach((it) => {
      const pr = presets[it.preset]; if (!pr) return; const w = mk('motions', it, 22); const p = pos(w, 'motions', it, it.x ?? 0.5, it.y ?? 0.5);
      pr.build(p, { ...it, W }, tl, it.start, it.end - it.start);
    });

    // Textos
    (P.overlays || []).forEach((it) => {
      const w = mk('overlays', it, 23); const p = pos(w, 'overlays', it, it.x ?? 0.5, it.y ?? 0.2); const s = it.size || 80;
      p.innerHTML = `<div class="a" style="font-family:'${it.font || 'Inter'}',Arial,sans-serif;font-size:${s}px;font-weight:800;line-height:1.12;text-align:center;white-space:pre-wrap;width:max-content;max-width:${W * 0.84}px;color:${it.color || '#fff'};${it.bg ? `background:${it.bg};padding:.2em .45em;border-radius:.2em;` : stroke(s)}">${esc(it.text)}</div>`;
      animIn(tl, p.firstChild, it.anim ?? 'pop', it.start, 0.35); animOut(tl, p.firstChild, it.animOut ?? 'fade', it.end);
    });

    // Legendas (no topo)
    const st = P.captionStyle || {};
    (P.captions || []).forEach((it) => {
      const w = mk('captions', it, 24); const p = pos(w, 'captions', it, 0.5, st.y ?? 0.72); const s = st.size || 64;
      p.innerHTML = `<div class="a" style="font-family:'${st.font || 'Inter'}',Arial,sans-serif;font-size:${s}px;font-weight:800;line-height:1.15;text-align:center;width:max-content;max-width:${W * 0.84}px;color:${st.color || '#fff'};${st.box ? 'background:rgba(0,0,0,.6);padding:.2em .45em;border-radius:.2em;' : stroke(s, st.contorno !== false)}">${esc(st.upper ? it.text.toUpperCase() : it.text)}</div>`;
      if ((st.anim ?? 'pop') !== 'none') animIn(tl, p.firstChild, st.anim ?? 'pop', it.start, 0.14);
    });

    // Áudio
    (P.audios || []).forEach((it) => {
      if (!it.src) return; const a = document.createElement('audio'); a.id = `au-${it.id}`; a.src = it.src; a.preload = 'auto';
      a.setAttribute('data-start', it.start); a.setAttribute('data-duration', +(it.end - it.start).toFixed(3)); a.setAttribute('data-media-start', it.mediaStart || 0); a.setAttribute('data-volume', it.volume ?? 0.25); a.setAttribute('data-track-index', 5);
      root.appendChild(a); out.push({ coll: 'audios', id: it.id, el: a, start: it.start, end: it.end, media: a, mediaStart: it.mediaStart || 0, volume: it.volume ?? 0.25 });
    });
    return out;
  }

  const api = { FONTS, ANIM_IN, ANIM_OUT, presets, schema, newMotion, mount, esc, videoBox, MOLDURA_PADRAO };
  g.HFScene = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
