import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';

const output = resolve(process.argv[2] || 'output/preview-pencarian-kata.html');
const input = resolve(process.argv[3] || 'data/words.json');
const html = await readFile('index.html', 'utf8');
const css = await readFile('styles.css', 'utf8');
const app = await readFile('app.js', 'utf8');
const data = JSON.parse(await readFile(input, 'utf8'));
// Preview inlines a 'b' sample so the fragment stays under the 1 MiB chat limit.
const preview = { ...data, words: data.words.filter(item => item.word.startsWith('b')).slice(0, 400) };
const markup = html.match(/<body>\s*([\s\S]*?)\s*<\/body>/)[1].replace('data-standalone', 'data-preview');
const escapeClosingScript = text => text.replace(/<\/script/gi, '<\\/script');
const vendor = await Promise.all([
  'vendor/gsap/gsap.min.js', 'vendor/motion/motion.js', 'vendor/lenis/lenis.min.js'
].map(file => readFile(file, 'utf8')));
const fragment = [
  '<style>',
  css.replace('body { margin: 0; }', ''),
  '#kata-app { min-height: 0; }',
  '</style>',
  markup.replace(/<svg class="search-icon"[\s\S]*?<\/svg>/, '<i class="search-icon" data-lucide="search" aria-hidden="true"></i>'),
  ...vendor.map(code => `<script>\n${escapeClosingScript(code)}\n</script>`),
  `<script>\n${escapeClosingScript(app)}\n</script>`,
  '<script>',
  '(function () {',
  '  const root = document.getElementById("kata-app");',
  '  root.querySelector("input").value = "b";',
  `  const exampleData = ${JSON.stringify(preview)};`,
  '  window.kataPreview = window.KataApp.mount(root, {',
  '    loadData: async () => exampleData,',
  '    loadLibrary: async name => ({ gsap: window.gsap, motion: window.Motion, lenis: window.Lenis })[name],',
  '    smoothScroll: false,',
  '    navigate: target => {',
  '      target.scrollIntoView({ behavior: "auto", block: "start" });',
  '      if (target.id === "pencarian") root.querySelector("input").focus({ preventScroll: true });',
  '    }',
  '  });',
  '})();',
  '</script>'
].join('\n');
if (Buffer.byteLength(fragment) >= 1024 * 1024) throw new Error('Preview exceeds inline limit');
await mkdir(dirname(output), { recursive: true });
await writeFile(output, fragment);
console.log(JSON.stringify({ output, input, version: preview.version, bytes: Buffer.byteLength(fragment), words: preview.words.length }));
