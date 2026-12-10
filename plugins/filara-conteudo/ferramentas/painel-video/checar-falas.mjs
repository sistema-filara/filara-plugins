#!/usr/bin/env node
// Confere o falas.txt ANTES de gerar a voz, pra o Tiesco não ter que revisar regra de voz toda vez.
// Uso: node checar-falas.mjs projetos/<slug>/falas.txt --alvo 45
// Erros (precisa corrigir): R no fim de sílaba, texto sem parágrafo, duração estimada fora do alvo.
// Avisos: frase longa, palavra repetida em frases seguidas, palavra em inglês falada.
// Ritmo medido na voz "Tiesco" (30/11/2026): ~3,5 palavras por segundo de fala (3,8 no take 7 e 3,46 no Sheets), sem contar as pausas.
import fs from 'node:fs';

const args = process.argv.slice(2);
const ia = args.indexOf('--alvo');
const alvo = ia >= 0 ? Number(args[ia + 1]) : null;
if (ia >= 0) args.splice(ia, 2);
const arq = args[0];
if (!arq) { console.error('uso: node checar-falas.mjs falas.txt [--alvo segundos]'); process.exit(1); }

// Pausas como o voz-frases.mjs faz hoje: ponto dentro do parágrafo é da própria IA (~0,35 s, fixo);
// troca de parágrafo é medida (0,7 s padrão, 0,5 s no mínimo quando aperta pro alvo).
const PPS = 3.5, P_PONTO = 0.35, P_PARAG = 0.7, P_PONTO_MIN = 0.35, P_PARAG_MIN = 0.5;
const txt = fs.readFileSync(arq, 'utf8').trim();
const paragrafos = txt.split(/\r?\n\s*\r?\n/).map((p) => p.replace(/\s+/g, ' ').trim()).filter(Boolean);
const frases = paragrafos.flatMap((p) => p.split(/(?<=[.!?])\s+/).filter(Boolean));
const palavras = txt.split(/\s+/).filter((w) => /\p{L}/u.test(w));
const erros = [], avisos = [];

// 1. R no fim de sílaba: r antes de consoante, ou r no fim da palavra. ("pra", "programa", "carro" passam.)
const INGLES = /^(meetings?|install|app|apps|desktop|online|claude\s*code|sheets|whiteboards?|dashboard|enterprise|team|free|pro|max)$/i;
const comR = [];
for (const w of palavras) {
  const limpa = w.toLowerCase().replace(/[^\p{L}]/gu, '');
  if (/r(?=[bcdfgjklmnpqstvxz])|r$/.test(limpa)) comR.push(limpa);
  if (INGLES.test(limpa) || /[kwy]/.test(limpa) && !/^(anthropic)$/.test(limpa)) avisos.push(`palavra em inglês falada: "${limpa}" (nome em inglês só na tela)`);
}
if (comR.length) erros.push(`R no fim de sílaba (o clone puxa o R caipira), reescreva a frase: ${[...new Set(comR)].join(', ')}`);

// 2. Parágrafo: sem linha em branco o texto vira um bloco e a pausa entre ideias some.
if (paragrafos.length < 2 && palavras.length > 40) erros.push('texto sem parágrafo: separe as ideias com uma linha em branco');

// 3. Frase longa e repetição entre frases seguidas.
const comuns = new Set('para pra como esse essa esses essas mais isso aqui ainda agora tudo todos todas porque quando ele ela eles elas teu tua teus tuas'.split(' '));
frases.forEach((f, i) => {
  const n = f.split(/\s+/).length;
  if (n > 32) avisos.push(`frase longa (${n} palavras), quebre em dois parágrafos: "${f.slice(0, 60)}..."`);
  if (n < 5 && i > 0 && !/\?$/.test(f) && i < frases.length - 1) erros.push(`frase curta solta dá "mini travada" na voz, junte com a seguinte por vírgula: "${f}"`);
  if (i > 0) {
    const a = new Set(frases[i - 1].toLowerCase().match(/\p{L}{5,}/gu) || []);
    const rep = (f.toLowerCase().match(/\p{L}{5,}/gu) || []).filter((w) => a.has(w) && !comuns.has(w));
    if (rep.length) avisos.push(`palavra repetida em frases seguidas (engasga): ${[...new Set(rep)].join(', ')}`);
  }
});

// 4. Duração estimada (fala + pausas do voz-frases.mjs).
const gapsPar = paragrafos.length - 1, gapsPonto = frases.length - paragrafos.length;
const fala = palavras.length / PPS;
const est = fala + gapsPar * P_PARAG + gapsPonto * P_PONTO;
const minimo = fala + gapsPar * P_PARAG_MIN + gapsPonto * P_PONTO_MIN;
let linhaDur = `duração estimada ${est.toFixed(1)} s (fala ${fala.toFixed(1)} s + pausas), mínimo com pausa apertada ${minimo.toFixed(1)} s`;
if (alvo) {
  if (minimo > alvo + 1) erros.push(`longo demais pro alvo de ${alvo} s: corte umas ${Math.ceil((minimo - alvo) * PPS)} palavras`);
  else if (est + 3 < alvo) avisos.push(`curto pro alvo de ${alvo} s: cabem umas ${Math.floor((alvo - est) * PPS)} palavras a mais`);
  linhaDur += ` · alvo ${alvo} s`;
}

console.log(`${palavras.length} palavras · ${frases.length} frases · ${paragrafos.length} parágrafos · ${linhaDur}`);
for (const e of erros) console.log('ERRO  ' + e);
for (const a of [...new Set(avisos)]) console.log('aviso ' + a);
if (!erros.length) console.log(avisos.length ? 'ok, com avisos' : 'ok');
process.exit(erros.length ? 1 : 0);
