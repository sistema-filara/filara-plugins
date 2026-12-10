#!/usr/bin/env node
// Gera a narração com a voz clonada do Tiesco no ElevenLabs e encurta os respiros longos.
// Uso: node voz.mjs "texto a falar" saida.mp3
//      node voz.mjs --arquivo roteiro-falas.txt saida.mp3
//      --sem-corte  mantém os respiros como a IA gerou
// A chave e a voz vêm de ELEVENLABS_* do arquivo de chaves (ver ../config.mjs). Nunca são impressas nem copiadas.
// Roteiro: evitar palavras com R no fim de sílaba (mostrar, chegar, verdade) e juntar frases curtas; ver referencias/voz-tiesco.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { lerEnv } from '../config.mjs';
const env = lerEnv();

const args = process.argv.slice(2);
const semCorte = args.includes('--sem-corte');
if (semCorte) args.splice(args.indexOf('--sem-corte'), 1);
let text;
if (args[0] === '--arquivo') { text = fs.readFileSync(args[1], 'utf8').trim(); args.splice(0, 2); } else text = args.shift();
const out = args[0];
if (!text || !out) { console.error('uso: node voz.mjs [--sem-corte] "texto" saida.mp3'); process.exit(1); }
for (const k of ['ELEVENLABS_API_KEY', 'ELEVENLABS_VOICE_ID']) if (!env[k]) { console.error('Falta', k, 'no .env'); process.exit(1); }

const num = (v, d) => (v === undefined || v === '' || isNaN(Number(v)) ? d : Number(v));
const body = {
  text,
  model_id: env.ELEVENLABS_MODEL_ID || 'eleven_multilingual_v2',
  language_code: 'pt',
  voice_settings: { stability: num(env.ELEVENLABS_STABILITY, 0.4), similarity_boost: num(env.ELEVENLABS_SIMILARITY, 0.85), style: num(env.ELEVENLABS_STYLE, 0.3), use_speaker_boost: true, speed: num(env.ELEVENLABS_SPEED, 1) },
};
const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${env.ELEVENLABS_VOICE_ID}?output_format=mp3_44100_128`, {
  method: 'POST', headers: { 'xi-api-key': env.ELEVENLABS_API_KEY, 'Content-Type': 'application/json; charset=utf-8', Accept: 'audio/mpeg' }, body: JSON.stringify(body),
});
if (!r.ok) { console.error('ElevenLabs recusou:', r.status, (await r.text()).slice(0, 300).replace(env.ELEVENLABS_API_KEY, '***')); process.exit(1); }
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(out, Buffer.from(await r.arrayBuffer()));

// Encurta respiros: trecho entre falas, sem ser silêncio, com ruído de ar, mais longo que MAX.
// Mantém começo e fim do respiro (emenda natural), mais baixo e com fade. Aprovado pelo Tiesco em 24/11/2026.
function encurtarRespiros(arquivo, MAX = 0.22, GANHO = 0.45) {
  const SR = 44100, FR = 0.02, N = Math.round(SR * FR);
  const dec = spawnSync('ffmpeg', ['-v', 'error', '-i', arquivo, '-ac', '1', '-ar', String(SR), '-f', 'f32le', '-'], { maxBuffer: 1 << 28 });
  if (dec.status !== 0) throw new Error('ffmpeg não decodificou o áudio');
  const s = new Float32Array(dec.stdout.buffer.slice(dec.stdout.byteOffset, dec.stdout.byteOffset + dec.stdout.length));
  const fr = [];
  for (let i = 0; i + N <= s.length; i += N) {
    let e = 0, z = 0;
    for (let j = i; j < i + N; j++) { e += s[j] * s[j]; if (j > i && (s[j] >= 0) !== (s[j - 1] >= 0)) z++; }
    fr.push({ db: 10 * Math.log10(e / N + 1e-12), zcr: z / N });
  }
  const pico = Math.max(...fr.map((x) => x.db));
  const quieto = fr.map((x) => x.db < pico - 22);
  const ar = fr.map((x) => x.db >= pico - 55 && x.db < pico - 22 && x.zcr > 0.06);
  const cortes = [];
  for (let i = 0; i < fr.length; ) {
    if (!quieto[i]) { i++; continue; }
    let k = i, temAr = 0;
    while (k < fr.length && quieto[k]) { if (ar[k]) temAr++; k++; }
    if (temAr * FR >= 0.12 && (k - i) * FR > MAX) cortes.push([i * N, k * N]);
    i = k;
  }
  if (!cortes.length) return { respiros: 0, removido: 0 };
  const partes = []; let pos = 0, removido = 0;
  const manter = Math.round(MAX * SR), meio = Math.floor(manter / 2), fade = Math.round(0.015 * SR);
  for (const [a, b] of cortes) {
    partes.push(s.subarray(pos, a));
    const resto = new Float32Array(meio * 2);
    for (let i = 0; i < meio; i++) { resto[i] = s[a + i] * GANHO; resto[meio + i] = s[b - meio + i] * GANHO; }
    for (let i = 0; i < fade; i++) { const g = i / fade; resto[meio - 1 - i] *= g; resto[meio + i] *= g; }
    partes.push(resto);
    removido += (b - a - meio * 2) / SR;
    pos = b;
  }
  partes.push(s.subarray(pos));
  const total = partes.reduce((n, p) => n + p.length, 0);
  const pcm = new Float32Array(total); let o = 0; for (const p of partes) { pcm.set(p, o); o += p.length; }
  const raw = arquivo + '.raw';
  fs.writeFileSync(raw, Buffer.from(pcm.buffer));
  const enc = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 'f32le', '-ar', String(SR), '-ac', '1', '-i', raw, '-b:a', '128k', arquivo], { encoding: 'utf8' });
  fs.unlinkSync(raw);
  if (enc.status !== 0) throw new Error(enc.stderr);
  return { respiros: cortes.length, removido };
}

const corte = semCorte ? null : encurtarRespiros(out);
const dur = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', out], { encoding: 'utf8' }).stdout.trim();
console.log(`ok: ${out} · ${Number(dur).toFixed(1)} s · modelo ${body.model_id} · estabilidade ${body.voice_settings.stability}` + (corte ? ` · ${corte.respiros} respiros encurtados (${corte.removido.toFixed(2)} s)` : ' · sem corte de respiro'));
