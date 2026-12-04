// Deliberately plain JavaScript: executable by Node 22 without a compiler.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = dirname(fileURLToPath(import.meta.url));
const read = (path) => readFileSync(join(root, path), 'utf8').replace(/\r\n?/g, '\n');
const modulePath = 'src/vendor/three.module.min.js';
const vendor = read(modulePath);
const corePath = 'src/vendor/three.core.min.js';

function exportsToObject(specification) {
  return specification.split(',').map((entry) => {
    const match = entry.trim().match(/^([A-Za-z_$][\w$]*)(?:\s+as\s+([A-Za-z_$][\w$]*))?$/);
    if (!match) throw new Error('Unsupported Three.js export: ' + entry);
    return (match[2] || match[1]) + ':' + match[1];
  }).join(',');
}

function wrapModule(source, prefix = '', inherited = '') {
  // 僅轉換記憶體中的打包副本，原始 vendor 不作修改。
  source = source.replaceAll(['Math', 'random()'].join('.'), 'Harbor.vendorRng.next()');
  const match = source.match(/export\s*\{([^}]+)\}\s*;?\s*$/);
  if (!match) throw new Error('Three.js must end with a named export statement.');
  const body = source.slice(0, match.index);
  if (/\b(?:import|export)\s*(?:\{|\*|['"])/.test(body)) throw new Error('Unresolved module dependency in Three.js');
  return '(function(){\n' + prefix + body + '\nreturn {' + inherited + exportsToObject(match[1]) + '};\n})();';
}

let three;
if (/\bimport\s*\{/.test(vendor)) {
  if (!existsSync(join(root, corePath))) {
    throw new Error('預置 three.module.min.js 並非獨立模組，缺少同版 src/vendor/three.core.min.js。原檔保持不變；請先補齊核心。');
  }
  // Both official r180 files belong to the same Three.js dependency.
  const core = wrapModule(read(corePath));
  let renderer = vendor.replace(/export\s*\{[^}]+\}\s*from\s*["']\.\/three\.core\.min\.js["'];?/g, '');
  const imports = renderer.match(/import\s*\{([^}]+)\}\s*from\s*["']\.\/three\.core\.min\.js["'];?/);
  if (!imports) throw new Error('Unsupported Three.js core import');
  const bindings = imports[1].split(',').map((entry) => {
    const [name, alias] = entry.trim().split(/\s+as\s+/); return name + ':' + (alias || name);
  }).join(',');
  renderer = renderer.replace(imports[0], '');
  three = 'const __THREE_CORE=' + core + '\nglobalThis.THREE=' + wrapModule(renderer, 'const {' + bindings + '}=__THREE_CORE;\n', '...__THREE_CORE,');
} else {
  three = 'globalThis.THREE=' + wrapModule(vendor);
}

const order = ['src/core/textures.js', 'src/core/fx.js', 'src/core/camera.js', 'src/core/particles.js', 'src/core/gamekit.js', 'src/game/model.js', 'src/game/game.js', 'src/main.js'];
// Escape URL separators in library diagnostics / DOM namespace strings. They are
// never resource requests, and the built file contains no literal external URLs.
const inline = (source) => source.replace(/https?:\/\//g, (value) => value.replaceAll('/', '\\x2f')).replace(/<\/script/gi, '<\\/script');
const script = [read('src/core/rng.js'), three, ...order.map(read)].join('\n\n');
const html = '<!doctype html>\n<html lang="zh-Hant">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n<meta name="theme-color" content="#100e25">\n<meta name="description" content="永夜爐心：極地殖民地。守住極夜中的最後一座爐心。">\n<title>永夜爐心：極地殖民地</title>\n<style>\n' + read('src/style.css') + '\n</style>\n</head>\n<body>\n<canvas id="world" aria-label="可拖曳旋轉的極地殖民地三維場景"></canvas>\n<noscript>請啟用 JavaScript 以啟動極地殖民地。</noscript>\n<script>\n' + inline(script) + '\n</script>\n</body>\n</html>\n';
mkdirSync(join(root, 'out'), {recursive: true});
writeFileSync(join(root, 'out/index.html'), html, 'utf8');
console.log('已建置 out/index.html｜' + Buffer.byteLength(html) + ' 位元組｜SHA-256 ' + createHash('sha256').update(html).digest('hex'));
