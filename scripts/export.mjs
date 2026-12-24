import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const htmlPath = path.join(root, 'index.html');
const cssPath = path.join(root, 'style.css');
const jsPath = path.join(root, 'dist', 'bundle.js');
const outDir = path.join(root, 'export');
const outPath = path.join(outDir, 'lucky_three.html');

const html = fs.readFileSync(htmlPath, 'utf8');
const css = fs.readFileSync(cssPath, 'utf8');
const js = fs.readFileSync(jsPath, 'utf8');

// Safely escape closing script tags if any exist inside bundled JS
const safeJs = js.replace(/<\/script>/gi, '<\\/script>');

const standalone = html
  .replace('<link rel="stylesheet" href="./style.css" />', `<style>\n${css}\n</style>`)
  .replace('<script type="module" src="./dist/bundle.js"></script>', `<script type="module">\n${safeJs}\n</script>`);

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outPath, standalone, 'utf8');
console.log(`Exported standalone playable build -> ${outPath} (${(Buffer.byteLength(standalone) / 1024).toFixed(1)} KB)`);
