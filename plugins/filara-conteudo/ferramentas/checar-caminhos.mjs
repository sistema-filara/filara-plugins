// Confere se todo "${CLAUDE_PLUGIN_ROOT}/..." citado no plugin aponta pra algo que existe.
//   node checar-caminhos.mjs <raiz-do-plugin>     → sai com 1 e lista os quebrados
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const EXT = new Set(['.md', '.mjs', '.cjs', '.js', '.py', '.sh', '.ps1']);
const REF = /\$\{CLAUDE_PLUGIN_ROOT\}\/([^\s"'`)<>]+)/g;

function arquivos(dir, base = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === 'node_modules' || e.name.startsWith('.') ? [] : arquivos(p, base);
    return EXT.has(path.extname(e.name)) && !e.name.endsWith('.test.mjs') ? [path.relative(base, p)] : [];
  });
}

export function checarCaminhos(raiz) {
  const quebrados = [];
  for (const arquivo of arquivos(raiz)) {
    fs.readFileSync(path.join(raiz, arquivo), 'utf8').split(/\r?\n/).forEach((texto, i) => {
      for (const [, caminho] of texto.matchAll(REF)) {
        const limpo = caminho.replace(/[.,:;]+$/, '');
        if (!fs.existsSync(path.join(raiz, limpo))) quebrados.push({ arquivo: arquivo.split(path.sep).join('/'), linha: i + 1, caminho: limpo });
      }
    });
  }
  return { quebrados };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1])) {
  const { quebrados } = checarCaminhos(path.resolve(process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '..')));
  for (const q of quebrados) console.log(`${q.arquivo}:${q.linha}  ${q.caminho}`);
  console.log(`${quebrados.length} caminhos quebrados`);
  process.exit(quebrados.length ? 1 : 0);
}
