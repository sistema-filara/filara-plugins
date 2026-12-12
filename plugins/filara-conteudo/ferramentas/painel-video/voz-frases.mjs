#!/usr/bin/env node
// Narração com pausa controlada: gera cada frase no ElevenLabs (com a frase de antes e a de depois como contexto,
// pra entonação continuar a mesma) e junta com silêncio medido: ponto, interrogação e troca de parágrafo.
// Criado em 30/11/2026 porque o corte de respiro do voz.mjs também encurtava a pausa do ponto final ("tá correndo").
// Uso: node voz-frases.mjs falas.txt saida.mp3 --alvo 45 [--remontar] [--ponto 0.45] [--paragrafo 0.8] [--virgula 0.30]
// Antes, sempre: node checar-falas.mjs falas.txt --alvo 45 (regras de texto do clone).
// falas.txt: uma linha em branco separa parágrafos. Mesma voz e config do voz.mjs (ELEVENLABS_* do arquivo de chaves, ver ../config.mjs).
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// Sem chave (plugin 0.2): --pedidos lista o que pedir à ferramenta gerar_voz do conector do sistema Filara;
// cada mp3 baixado vai pra <saida>-frases/NN.mp3 e a montagem usa esses arquivos em vez de chamar o ElevenLabs.
import { lerEnv } from '../config.mjs';
const env = lerEnv();

const args = process.argv.slice(2);
const opt = (n, d) => { const i = args.indexOf(n); if (i < 0) return d; const v = Number(args[i + 1]); args.splice(i, 2); return v; };
const P_PONTO = opt('--ponto', 0.45), P_PARAG = opt('--paragrafo', 0.7), P_VIRG = opt('--virgula', 0.45), ALVO = opt('--alvo', 0);
const PEDIDOS = args.includes('--pedidos'); if (PEDIDOS) args.splice(args.indexOf('--pedidos'), 1);
const REMONTAR = args.includes('--remontar'); if (REMONTAR) args.splice(args.indexOf('--remontar'), 1);
// --antes "texto": contexto do que vem antes (pra regravar só um trecho mantendo a entonação).
const iAntes = args.indexOf('--antes'); const CONTEXTO_ANTES = iAntes >= 0 ? args.splice(iAntes, 2)[1] : '';
const [arq, out] = args;
if (!arq || !out) { console.error('uso: node voz-frases.mjs falas.txt saida.mp3 [--ponto s] [--paragrafo s] [--virgula s]'); process.exit(1); }

const paragrafos = fs.readFileSync(arq, 'utf8').trim().split(/\r?\n\s*\r?\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
// Padrão (30/11, 2ª versão): um pedido por PARÁGRAFO. Gerar frase a frase fazia cada frase curta ("É isso mesmo.")
// terminar com entonação de fim e dar uma "mini travada". Dentro do parágrafo a IA faz a pausa do ponto sozinha;
// a pausa medida fica só na troca de parágrafo. --por-frase volta ao modo antigo.
const POR_FRASE = args.includes('--por-frase'); if (POR_FRASE) args.splice(args.indexOf('--por-frase'), 1);
const frases = [];
paragrafos.forEach((p, pi) => {
  const fs_ = POR_FRASE ? p.split(/(?<=[.!?])\s+/).filter(Boolean) : [p];
  fs_.forEach((f, fi) => frases.push({ texto: f, fimParagrafo: fi === fs_.length - 1 && pi < paragrafos.length - 1 }));
});

const SR = 44100;
const num = (v, d) => (v === undefined || v === '' || isNaN(Number(v)) ? d : Number(v));
// Expressão (30/11): estabilidade menor e estilo maior = voz menos monótona. O gancho (1º parágrafo) pode ter mais energia.
const settings = { stability: opt('--estabilidade', num(env.ELEVENLABS_STABILITY, 0.4)), similarity_boost: num(env.ELEVENLABS_SIMILARITY, 0.85), style: opt('--estilo', num(env.ELEVENLABS_STYLE, 0.3)), use_speaker_boost: true, speed: num(env.ELEVENLABS_SPEED, 1) };
const settingsGancho = { ...settings, stability: opt('--gancho-estabilidade', settings.stability), style: opt('--gancho-estilo', settings.style) };

function decodificar(arquivo) {
  const dec = spawnSync('ffmpeg', ['-v', 'error', '-i', arquivo, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  if (dec.status !== 0) throw new Error('ffmpeg não decodificou ' + arquivo);
  return new Float32Array(dec.stdout.buffer.slice(dec.stdout.byteOffset, dec.stdout.byteOffset + dec.stdout.length));
}

async function tts(texto, antes, depois, gancho = false) {
  if (!env.ELEVENLABS_API_KEY || !env.ELEVENLABS_VOICE_ID) {
    console.error('Falta o áudio deste trecho. Rode com --pedidos, peça cada trecho à ferramenta gerar_voz do conector do sistema Filara,');
    console.error('baixe cada um no "arquivo" indicado (transferir.mjs baixar) e rode este comando de novo.');
    process.exit(1);
  }
  const body = { text: texto, model_id: env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2', language_code: 'pt', voice_settings: gancho ? settingsGancho : settings };
  if (antes) body.previous_text = antes;
  if (depois) body.next_text = depois;
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${env.ELEVENLABS_VOICE_ID}?output_format=mp3_44100_128`, {
    method: 'POST', headers: { 'xi-api-key': env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json; charset=utf-8', Accept: 'audio/mpeg' }, body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error('ElevenLabs recusou: ' + r.status + ' ' + (await r.text()).slice(0, 200).replace(env.ELEVENLABS_API_KEY, '***'));
  const tmp = out + '.tmp.mp3';
  fs.writeFileSync(tmp, Buffer.from(await r.arrayBuffer()));
  try { return decodificar(tmp); } finally { fs.unlinkSync(tmp); }
}

// Dentro da frase: pausa de vírgula/respiro maior que P_VIRG vira P_VIRG (respiro mais baixo). Tira o silêncio das pontas.
function limpar(s) {
  const FR = 0.02, N = Math.round(SR * FR), fr = [];
  for (let i = 0; i + N <= s.length; i += N) { let e = 0; for (let j = i; j < i + N; j++) e += s[j] * s[j]; fr.push(10 * Math.log10(e / N + 1e-12)); }
  const pico = Math.max(...fr), q = fr.map((d) => d < pico - 30);
  // Pontas: mede com limiar bem mais baixo (-50 dB) e deixa folga, senão corta o fim da última sílaba
  // (30/11: "embaixo" saía cortado e o Tiesco sentiu o final seco).
  const borda = fr.map((d) => d < pico - 50);
  let a = borda.findIndex((x) => !x), b = borda.length - 1 - [...borda].reverse().findIndex((x) => !x);
  a = Math.max(0, a - 3); b = Math.min(q.length, b + 8);
  const partes = []; let i = a;
  while (i < b) {
    if (!q[i]) { let k = i; while (k < b && !q[k]) k++; partes.push(s.subarray(i * N, k * N)); i = k; continue; }
    let k = i; while (k < b && q[k]) k++;
    const dur = (k - i) * FR;
    if (dur <= P_VIRG) partes.push(s.subarray(i * N, k * N));
    else { const m = Math.round((P_VIRG / 2) * SR), r = new Float32Array(m * 2); for (let x = 0; x < m; x++) { r[x] = s[i * N + x] * 0.45; r[m + x] = s[k * N - m + x] * 0.45; } partes.push(r); }
    i = k;
  }
  const tot = partes.reduce((n, p) => n + p.length, 0), o = new Float32Array(tot); let p = 0; for (const x of partes) { o.set(x, p); p += x.length; }
  const f = Math.round(0.012 * SR), fo = Math.round(0.08 * SR);
  for (let x = 0; x < f && x < o.length; x++) o[x] *= x / f;
  for (let x = 0; x < fo && x < o.length; x++) o[o.length - 1 - x] *= x / fo;
  return o;
}

// Cada frase fica guardada em <saida>-frases/; com --remontar só reajusta as pausas, sem gerar de novo.
const pasta = out.replace(/\.mp3$/i, '') + '-frases';
const nome = (i) => String(i).padStart(2, '0');
const contexto = (i) => (i === 0 ? CONTEXTO_ANTES : '') || frases.slice(Math.max(0, i - 2), i).map((f) => f.texto).join(' ');
if (PEDIDOS) {
  console.log(JSON.stringify(frases.map((f, i) => ({ arquivo: path.join(pasta, `${nome(i)}.mp3`), texto: f.texto, antes: contexto(i), depois: frases[i + 1]?.texto || '', gancho: i === 0 })), null, 2));
  process.exit(0);
}
fs.mkdirSync(pasta, { recursive: true });
const falas = [];
for (let i = 0; i < frases.length; i++) {
  const fT = path.join(pasta, `${String(i).padStart(2, '0')}.txt`), fA = path.join(pasta, `${String(i).padStart(2, '0')}.f32`);
  if (REMONTAR && fs.existsSync(fA) && fs.readFileSync(fT, 'utf8') === frases[i].texto) {
    const b = fs.readFileSync(fA); falas.push(new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)));
  } else {
    const mp3 = path.join(pasta, `${nome(i)}.mp3`);
    const a = limpar(fs.existsSync(mp3) ? decodificar(mp3) : await tts(frases[i].texto, contexto(i), frases[i + 1]?.texto || '', i === 0));
    fs.writeFileSync(fA, Buffer.from(a.buffer, a.byteOffset, a.byteLength)); fs.writeFileSync(fT, frases[i].texto);
    falas.push(a);
  }
  process.stdout.write(`frase ${i + 1}/${frases.length}\r`);
}

// Pausas: padrão ponto/parágrafo; com --alvo, ajusta todas na mesma proporção pra bater o tempo
// (nunca abaixo de 0,3 s no ponto e 0,5 s no parágrafo, nem acima de 1,3x o padrão).
const gapBase = frases.slice(0, -1).map((f) => (f.fimParagrafo ? P_PARAG : /[?!]$/.test(f.texto) ? P_PONTO + 0.05 : P_PONTO));
const fala = falas.reduce((n, a) => n + a.length, 0) / SR;
let k = 1, aviso = '';
if (ALVO) {
  const soma = gapBase.reduce((a, b) => a + b, 0);
  k = Math.min(1.3, Math.max(0.3 / P_PONTO, 0.5 / P_PARAG, (ALVO - fala) / soma));
  const final = fala + soma * k;
  if (final > ALVO + 0.5) aviso = ` · PASSOU ${(final - ALVO).toFixed(1)} s do alvo: corte umas ${Math.ceil((final - ALVO) * 3.8)} palavras`;
  if (final < ALVO - 1.5) aviso = ` · FALTOU ${(ALVO - final).toFixed(1)} s pro alvo: cabem umas ${Math.floor((ALVO - final) * 3.8)} palavras`;
}
const blocos = [];
falas.forEach((a, i) => { blocos.push(a); if (i < gapBase.length) blocos.push(new Float32Array(Math.round(gapBase[i] * k * SR))); });
const tot = blocos.reduce((n, p) => n + p.length, 0), pcm = new Float32Array(tot); let o = 0; for (const b of blocos) { pcm.set(b, o); o += b.length; }
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
const raw = out + '.raw'; fs.writeFileSync(raw, Buffer.from(pcm.buffer));
const enc = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', raw, '-b:a', '128k', out], { encoding: 'utf8' });
fs.unlinkSync(raw);
if (enc.status !== 0) { console.error(enc.stderr); process.exit(1); }
console.log(`ok: ${out} · ${(tot / SR).toFixed(1)} s (fala ${fala.toFixed(1)} s) · ${frases.length} frases em ${paragrafos.length} parágrafos · pausa ponto ${(P_PONTO * k).toFixed(2)}s, parágrafo ${(P_PARAG * k).toFixed(2)}s, vírgula até ${P_VIRG}s${aviso}`);
