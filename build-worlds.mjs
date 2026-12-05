// Packages Mars, City, Garden, jungle and Saturn (the .html files next to this script) as ONE Buzz plugin, "Worlds".
//   npm i && npm run build:worlds     ->  worlds-plugin/manifest.json + worlds-plugin/plugin.js
// Buzz's content-security policy blocks inline <script> and CDN scripts in iframes but allows blob: scripts, so:
//  * every top-level inline <script> of each page is split off and loaded from a blob URL at runtime
//  * each page's embedded "Wooden Arrow Ring" iframe imports three.js from a CDN; three is bundled with esbuild instead
//  * the "Other worlds" links (a[data-w]) switch worlds inside the plugin instead of navigating to a .html file
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const here = path.dirname(fileURLToPath(import.meta.url));
const FILES = { mars: 'Mars.html', city: 'City.html', garden: 'Garden.html', jungle: 'jungle.html', saturn: 'Saturn.html' };
const TITLES = { mars: 'Mars', city: 'Neon Meridian', garden: 'Abyssal Garden', jungle: 'Emerald Canopy', saturn: 'Saturn' };
const rings = {}; // sha1 -> bundled ring script, shared when identical
const worlds = {};

for (const [id, file] of Object.entries(FILES)) {
  const src = readFileSync(path.join(here, file), 'utf8');
  // split into html chunks and top-level inline scripts (inner </script> are escaped as <\/script> in the page)
  const chunks = [], scripts = [];
  let pos = 0;
  for (;;) {
    const o = src.indexOf('<script>', pos);
    if (o < 0) break;
    const c = src.indexOf('</script>', o);
    chunks.push(src.slice(pos, o));
    scripts.push(src.slice(o + 8, c));
    pos = c + 9;
  }
  chunks.push(src.slice(pos));
  // the ring page: NAME=`<!doctype ...` inside one of the scripts
  let ring = null;
  scripts.forEach((code, k) => {
    const m = /([A-Za-z_$][\w$]*)=`<!doctype/.exec(code);
    if (!m) return;
    if (ring) throw new Error(id + ': two ring pages');
    const name = m[1], start = m.index + name.length + 1;
    let end = start + 1;
    while (code[end] !== '`') end += code[end] === '\\' ? 2 : 1;
    const html = new Function('return `' + code.slice(start + 1, end) + '`')();
    const imap = html.match(/<script type="importmap">[^]*?<\/script>/), mod = html.match(/<script type="module">([^]*?)<\/script>/);
    if (!imap || !mod) throw new Error(id + ': ring scripts not found');
    const shell = html.replace(imap[0], '').replace(mod[0], '');
    let out = code.slice(0, start) + JSON.stringify(shell) + code.slice(end + 1);
    const re = new RegExp('([A-Za-z_$][\\w$]*)\\.srcdoc=' + name.replace(/\$/g, '\\$') + '(?![\\w$])', 'g');
    if ((out.match(re) || []).length !== 1) throw new Error(id + ': srcdoc assignment not found exactly once');
    out = out.replace(re, (_, el) => `${el}.srcdoc=${name}.replace("</body>",'<script src="'+window.RING_URL+'"><\\/script></body>')`);
    scripts[k] = out;
    ring = { mod: mod[1] };
  });
  if (!ring) throw new Error(id + ': ring page not found');
  const r = await build({ stdin: { contents: ring.mod, resolveDir: here, sourcefile: 'ring.js' }, bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, legalComments: 'none' });
  const js = r.outputFiles[0].text, key = createHash('sha1').update(js).digest('hex').slice(0, 8);
  rings[key] = js;
  worlds[id] = { chunks, scripts, ring: key };
  console.log(`${id}: ${chunks.length - 1} script(s), ring ${key}`);
}

const q = (x) => JSON.stringify(x).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const pluginJs = `const WORLDS = ${q(worlds)};
const RINGS = ${q(rings)};
export const inject = ["react", "pages"];
export function apply(ctx) {
  const React = ctx.react;
  ctx.pages.register({
    id: "main",
    title: "Worlds",
    primary: true,
    component: function Worlds() {
      const [world, setWorld] = React.useState("mars");
      const [src, setSrc] = React.useState(null);
      React.useEffect(() => {
        const urls = [];
        const url = (text) => { const u = URL.createObjectURL(new Blob([text], { type: "text/javascript" })); urls.push(u); return u; };
        const tag = (u) => '<script src="' + u + '"><\\/script>';
        const w = WORLDS[world];
        // runs first in the page: where the ring script is, and the world links ("Other worlds") ask the plugin to switch
        const boot = 'window.RING_URL=' + JSON.stringify(url(RINGS[w.ring])) + ';' +
          'document.addEventListener("click",function(e){var a=e.target&&e.target.closest&&e.target.closest("a[data-w]");' +
          'if(a){e.preventDefault();parent.postMessage({buzzWorld:a.getAttribute("data-w")},"*")}},true);';
        let html = w.chunks[0] + tag(url(boot));
        w.scripts.forEach((s, i) => { html += tag(url(s)) + w.chunks[i + 1]; });
        setSrc(html);
        return () => urls.forEach((u) => URL.revokeObjectURL(u));
      }, [world]);
      React.useEffect(() => {
        const on = (e) => { const id = e.data && e.data.buzzWorld; if (id && WORLDS[id]) setWorld(id); };
        window.addEventListener("message", on);
        return () => window.removeEventListener("message", on);
      }, []);
      if (!src) return null;
      return React.createElement("iframe", {
        key: world,
        srcDoc: src,
        title: "Worlds",
        allow: "fullscreen; autoplay; gamepad",
        style: { border: 0, width: "100%", height: "100%", minHeight: "100vh", display: "block", background: "#000" },
      });
    },
  });
}
`;
const dir = path.join(here, 'worlds-plugin');
mkdirSync(dir, { recursive: true });
const manifest = { id: 'northstar.worlds', name: 'Worlds', apiVersion: 1, description: 'Mars, Neon Meridian, Abyssal Garden, Emerald Canopy and Saturn: five WebGPU worlds you can fly between.' };
writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
writeFileSync(path.join(dir, 'plugin.js'), pluginJs);
console.log(`worlds-plugin/plugin.js: ${(pluginJs.length / 1024).toFixed(0)} kB, ${Object.keys(rings).length} distinct ring bundle(s)`);
