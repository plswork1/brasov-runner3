// Single HTML. Email and guest on disk, plus Google on an authorized web origin.
import { build } from 'vite';
import { readFileSync, writeFileSync } from 'node:fs';

const result = await build({
  mode: 'capacitor',
  build: {
    write: false,
    cssCodeSplit: false,
    rolldownOptions: { output: { codeSplitting: false } },
  },
});
const files = (Array.isArray(result) ? result : [result]).flatMap(b => b.output);
const js = files.filter(f => f.type === 'chunk');
if (js.length !== 1) throw Error('Expected one script');
const css = files.find(f => f.fileName.endsWith('.css')).source;
const html = files.find(f => f.fileName === 'index.html').source;
const icon = readFileSync('public/icons/icon.svg').toString('base64');
const page = html.replace(/<link[^>]+(?:stylesheet|apple-touch-icon)[^>]*>/g, '')
  .replace('icons/icon.svg', 'data:image/svg+xml;base64,' + icon)
  .replace(/<script type="module"[^>]*><\/script>/, () =>
    '<style>' + css + '</style><script type="module">' + js[0].code.replace(/<\/script/gi, '<\\/script') + '</script>');
writeFileSync('Brasov-Runner.html', page);

