// Packages the seven episodes of Project Goals as ONE Buzz plugin, "Goals": the site's groundwater and aquatic worlds
// (../cloudroot/project/goals/world/groundwater/ and aquatic/), City, jungle and Mars (the .html files next to this script), and
// two finished pages of the site's, Heritage Grove and Studio Square (world/biodiversity/ and economy/scene.html).
//   npm i && npm run build:goals     ->  goals-plugin/manifest.json + goals-plugin/plugin.js, and unminified/*.html
//   plugin.js is copied to ../cloudroot/project/goals/world/goals-plugin.js too, which world/index.html there shows, and each
//   scene is written there on its own too, for its goal's folder: world/conservation/canopy.js, internet/meridian.js and
//   space/mars.js, biodiversity/biodiversity.js and economy/economy.js, which their index.html show, with world/goals-ring.js.
// Each episode is a goal's story (world.csv's Story column), in world/episodes.js's order: cave, kelp, canopy, meridian, mars;
// a page goes where its SOURCES entry says (biodiversity first, economy last).
//
// Nothing it reads is changed: everything is done to copies.
//  * groundwater and aquatic are bundled with esbuild from the site's files, with their hotspots, assets and floorplans as
//    files in the bundle, in a page of their own (their #fullscreen, without localsite)
//  * the three scenes are printed readably (unminified/*.html), what they no longer need is taken out, the patches in
//    goals/<story>/patches.js are applied, and they're minified again
//  * as in build-worlds.mjs, every top-level inline <script> is loaded from a blob URL at runtime (Buzz's CSP), and each
//    scene's "Wooden Arrow Ring" iframe gets three.js bundled instead of from a CDN
//  * a page that loads the Scene Builder's shared navigation (/project/goals/world/scene-nav.js) gets that file inlined in
//    place of its <script src>
//  * goals/nav.js runs first in each page: the Episodes tab, travel between them, a tour, keys and tools, and for the three
//    scenes the panel (world/panels.js) and no intro screen
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build, transform } from 'esbuild';

const here = path.dirname(fileURLToPath(import.meta.url));
const GOALS = path.resolve(here, '../cloudroot/project/goals'); // the Project Goals folder
const BASE = 'https://goals.buzz.invalid'; // the goals' files are fetched from here, and answered from the bundle (nav.js)
const SITE = 'https://cloud.model.earth'; // where a goal without an episode opens, in a new tab
const TOUR_SECONDS = 60;
// plugin.js is also copied here, for the page that shows it on the site: /project/goals/world/ (its index.html)
const SITE_COPY = path.join(GOALS, 'world/goals-plugin.js');
const UNMINIFIED = path.join(here, 'unminified');
// The scenes' creators (a SOURCES entry's creator): their logos and cards, on the right of their episodes in the Episodes tab.
// The list, the logos and the code that shows them are WorldSeasons' (buzz/worldseasons/creators/creators.mjs and
// src/creators.ts), the same as WorldSeasons Spring's Episodes lists show, so they're kept in one place.
const WS = [path.resolve(here, '../buzz/worldseasons'), path.resolve(here, '../cloudroot/buzz/worldseasons')].find((d) => existsSync(path.join(d, 'creators/creators.mjs')));
if (!WS) throw new Error('Not found: ../buzz/worldseasons/creators/creators.mjs (the scenes\' creators)');
const { creatorsFor, CREATORS_TS } = await import(pathToFileURL(path.join(WS, 'creators/creators.mjs')).href);
// Where each episode comes from. A world is a folder of the site's, with its world.js; a scene is an .html file here.
const SOURCES = {
  cave: { world: 'world/groundwater', api: 'GroundwaterWorld', ownTour: true },
  kelp: { world: 'world/aquatic', api: 'AbyssWorld', license: 'abyssal-garden-license.md' },
  // A scene's light is for what's added to it (goals/scene.js): the sun's direction and color, the sky's, and the fog's color
  // and density. plan is the heights of its floorplan's two cuts. flyKey: F starts the fly-through (canopy's F is its own).
  canopy: { file: 'jungle.html', creator: 'senara', plan: [-38, -28], light: { dir: [.3, .9, .25], sun: [1.1, 1, .8], sky: [.25, .35, .2], fog: [.32, .42, .3, .006] } },
  meridian: { file: 'City.html', creator: 'senara', flyKey: true, plan: [4, 40], light: { dir: [.2, .7, .4], sun: [.35, .4, .6], sky: [.25, .25, .4], fog: [.06, .07, .14, .004] } },
  mars: { file: 'Mars.html', creator: 'senara', flyKey: true, plan: [-38, -20], light: { dir: [.5, .6, -.3], sun: [.62, .46, .34], sky: [.3, .2, .15], fog: [.5, .32, .22, .006] } },
  // A page is a finished scene of the site's, a single file built by its own tools from a src/ folder: its goal's folder's
  // scene.html (page), joined from src (the folder that holds src/, from the Project Goals folder) as its tools do (join:
  // "wgsl", src/*.wgsl and *.js with the shaders in WGSL; "js", src/NN-*.js with the shaders inside). Its patches, hotspots,
  // assets and floorplan are in dir (from here), as a scene's are in goals/<story>/. Its place, title and goal's number are in
  // world/episodes.js, as every episode's are (its goal has no story in world.csv). ownTour: T is its own guided tour. Heritage Grove's patches are buzz/worldseasons/grove's, which WorldSeasons Spring uses.
  biodiversity: { page: 'world/biodiversity', src: 'world/biodiversity', join: 'wgsl', mit: true, dir: '../cloudroot/buzz/worldseasons/grove', ownTour: true, flyKey: true, plan: [1, 6], light: { dir: [-.8, .45, .36], sun: [1.15, 1, .85], sky: [.32, .36, .42], fog: [.55, .58, .62, .004] } },
  economy: { page: 'world/economy', src: '../builder/atlanta-city-holiday-celebrations-scene', join: 'js', dir: 'goals/economy', ownTour: true, flyKey: true, plan: [1.5, 8], light: { dir: [.42, .5, -.76], sun: [.4, .42, .62], sky: [.2, .22, .36], fog: [.03, .03, .06, .004] } },
};
if (!existsSync(GOALS)) throw new Error('Not found: ' + GOALS);
const read = (...p) => readFileSync(path.join(...p), 'utf8');
const count = (text, re) => (text.match(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g')) || []).length;
const once = (text, re, what) => { const n = count(text, re); if (n !== 1) throw new Error(`${what}: found ${n} times, not once`); };

// ---- The episodes: their order, titles and Episodes tab labels from world/episodes.js (the one list of them), their goals
// from world.csv's Story column or the number episodes.js gives, and the goals'
// folder names and colors from world-goals.js (WORLD_ART), so they stay in step with the site
// (read as text: the site's folder has no package.json that says its .js files are modules)
const episodesJs = read(GOALS, 'world/episodes.js'), list = /export const EPISODES = (\[[^]*?\]);/.exec(episodesJs);
if (!list) throw new Error('EPISODES not found in world/episodes.js');
const EPISODES = new Function('return ' + list[1])();
const worldGoalsJs = read(GOALS, 'js/world-goals.js'), csv = read(GOALS, 'world.csv');
const parseCsv = (text) => { const [names, ...rows] = text.trim().split(/\r?\n/).map((l) => l.split(',')); return rows.map((r) => Object.fromEntries(names.map((n, i) => [n, r[i] || '']))); }; // world.csv has no quotes
const ART = Object.fromEntries([...worldGoalsJs.matchAll(/(\d+): \{ name: "([\w-]+)", color: "(#[0-9a-fA-F]{3,8})"/g)].map((m) => [m[1], { key: m[2], color: m[3] }]));
const GOAL_ROWS = parseCsv(csv);
const ORDER = EPISODES.map((e) => e.story);
const EP = {};
for (const e of EPISODES) {
  const src = SOURCES[e.story];
  if (!src) throw new Error(`${e.story}: an episode in episodes.js without a source in SOURCES`);
  const g = e.goal != null ? GOAL_ROWS.find((r) => Number(r.Number) === e.goal) : GOAL_ROWS.find((r) => r.Story === e.story);
  if (!g || !ART[g.Number]) throw new Error(`${e.story}: no goal in world.csv ${e.goal != null ? 'numbered ' + e.goal : 'with this story'}`);
  EP[e.story] = { ...src, title: e.title, ...(e.label ? { label: e.label } : {}), ...(e.line ? { line: e.line } : {}), goal: Number(g.Number), name: e.name || g.Goal, ...ART[g.Number], icon: `/project/goals/world/img/icons/${ART[g.Number].key}.svg`, kind: src.file || src.page ? 'scene' : 'world' };
  console.log(`${e.story}: ${e.title}, goal ${g.Number}, ${g.Goal} (${ART[g.Number].key})`);
}
for (const s of Object.keys(SOURCES)) if (!EP[s]) throw new Error(`${s}: in SOURCES but not in episodes.js`);

// The creators the episodes name, each logo as a data: URL
const creators = creatorsFor(ORDER, (id) => EP[id].creator);

// ---- Files nav.js answers fetch() with
const FILES = { '/project/goals/world.csv': csv, '/project/goals/world/plan.svg': '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"></svg>', '/project/goals/world/trees.csv': read(GOALS, 'world/trees.csv') };
for (const f of readdirSync(path.join(GOALS, 'world/img/icons')).filter((f) => f.endsWith('.svg'))) FILES['/project/goals/world/img/icons/' + f] = read(GOALS, 'world/img/icons', f);
for (const id of ORDER) {
  if (!FILES[EP[id].icon]) throw new Error('No icon: ' + EP[id].icon);
  const w = EP[id].world;
  if (w) { for (const f of ['hotspots.csv', 'assets.csv', 'floorplan.svg', 'found.csv', 'added.csv']) if (existsSync(path.join(GOALS, w, f))) FILES[`/project/goals/${w}/${f}`] = read(GOALS, w, f); }
  // a scene's own, kept here beside its patches: goals/<story>/hotspots.csv, assets.csv and floorplan.svg (goals/scene.js), and
  // a page's in its dir
  else { const d = path.resolve(here, EP[id].dir || path.join('goals', id)); for (const f of ['hotspots.csv', 'assets.csv', 'floorplan.svg']) if (existsSync(path.join(d, f))) FILES[`/goals/${id}/${f}`] = read(d, f); }
}

// ---- The site's modules, bundled: import.meta.url becomes a URL under BASE, so what they fetch comes from FILES
const config = { base: BASE, site: SITE, tourSeconds: TOUR_SECONDS, order: ORDER, files: FILES, episodes: Object.fromEntries(ORDER.map((id) => { const { file, world, license, page, src, join, dir, mit, creator, ...e } = EP[id]; return [id, e]; })), creators };
const goalsPlugin = {
  name: 'goals',
  setup(b) {
    b.onResolve({ filter: /^goals-config$/ }, () => ({ path: 'goals-config', namespace: 'goals-config' }));
    b.onLoad({ filter: /.*/, namespace: 'goals-config' }, () => ({ contents: 'export default ' + JSON.stringify(config), loader: 'js' }));
    b.onResolve({ filter: /^@goals\// }, (a) => ({ path: path.join(GOALS, a.path.slice(7)) }));
    b.onResolve({ filter: /^ws-creators$/ }, () => ({ path: CREATORS_TS })); // the creators' logos and card, from WorldSeasons
    b.onLoad({ filter: /\.js$/ }, (a) => {
      if (!a.path.startsWith(GOALS + path.sep)) return undefined;
      const rel = path.relative(GOALS, a.path).split(path.sep).join('/');
      let code = readFileSync(a.path, 'utf8').replaceAll('import.meta.url', JSON.stringify(`${BASE}/project/goals/${rel}`));
      if (rel === 'js/world-goals.js') { once(code, /let sheet = false;/, 'world-goals.js sheet'); code = code.replace('let sheet = false;', 'let sheet = true; // its CSS is in the page'); }
      return { contents: code, loader: 'js' };
    });
  },
};
const bundle = async (entry, banner = '') => (await build({ entryPoints: [entry], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, legalComments: 'none', banner: { js: banner }, plugins: [goalsPlugin], logLevel: 'warning' })).outputFiles[0].text;
const NAV = await bundle(path.join(here, 'goals/nav.js'));
const sharedCss = [read(GOALS, 'css/world-goals.css'), read(GOALS, 'world/flythru.css'), read(GOALS, 'world/panels.css'), read(here, 'goals/nav.css')];
const style = (parts) => {
  const css = parts.join('\n');
  for (const m of css.matchAll(/url\(\s*["']?(?!data:|#|%23)([^"')]+)/g)) throw new Error('A url() the plugin has no file for: ' + m[1]);
  return '<style>' + css.replace(/<\/style/gi, '<\\/style') + '</style>';
};
console.log(`nav: ${(NAV.length / 1024).toFixed(0)} kB js`);

const worlds = {}; // id -> { chunks, scripts, ring }: the page's html between its scripts
const rings = {}; // sha1 -> bundled ring script, shared when identical

// ---- groundwater and aquatic: their #fullscreen from index.html, their CSS, and world.js bundled
for (const id of ORDER.filter((id) => EP[id].kind === 'world')) {
  const { world, api, license } = EP[id], page = read(GOALS, world, 'index.html');
  const start = page.indexOf('<div id="fullscreen"'), end = page.indexOf('<div class="content contentpadding">');
  if (start < 0 || end < start) throw new Error(`${id}: #fullscreen and the readme's div not found in ${world}/index.html`);
  const markup = page.slice(start, end).replace(/\s+data-talk(?:-icon)?="[^"]*"/g, '').trim();
  const links = [...page.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => path.join(GOALS, world, m[1]));
  if (!links.length) throw new Error(`${id}: no stylesheets in ${world}/index.html`);
  // Without localsite: #fullscreen fills the page, and of the help below it only the credit stays, over the world
  const own = `html,body{margin:0;height:100%;overflow:hidden;background:#000;color:#eef4fb;font-family:system-ui,sans-serif}html body #fullscreen{position:relative;width:100%;height:100%}.gw-help,.abyss-credit>span:not(:last-child){display:none}.abyss-credit{position:absolute;left:12px;bottom:6px;z-index:5;padding:0;font-size:11px;opacity:.6}`;
  const css = [own, ...links.map((f) => readFileSync(f, 'utf8')), read(here, 'goals/nav.css')];
  let banner = '';
  if (license) { const text = read(GOALS, world, license).replace(/\*\//g, '* /'); banner = `/*!\n${text}\n*/`; if (!/MIT License/.test(text)) throw new Error(`${id}: ${license} has no MIT License`); }
  const js = await bundle(path.join(GOALS, world, 'world.js'), banner);
  if (license && !js.includes('MIT License')) throw new Error(`${id}: the license isn't in the bundle`);
  const head = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${EP[id].title}</title>${style(css)}</head><body>`;
  worlds[id] = { chunks: [head + markup + '\n', '</body></html>'], scripts: [js] };
  console.log(`${id}: ${world}, ${(js.length / 1024).toFixed(0)} kB js, as window.${api}`);
}

// ---- The three scenes: readable copies, then the changes, then minified again
const removeDiscarded = (id, html) => { // markup the scripts don't look up: the title and subtitle, and the "Other worlds" footer
  for (const [re, what] of [[/<h1>[^]*?<\/h1>/, 'title'], [/<p class=sub>[^]*?<\/p>/, 'subtitle'], [/<div id=f><nav aria-label="Other worlds">[^]*?<\/nav>[^]*?<\/div>/, '"Other worlds" footer']]) {
    once(html, re, `${id} ${what}`); html = html.replace(re, '');
  }
  return html;
};
mkdirSync(UNMINIFIED, { recursive: true });
const sceneCss = style(sharedCss);

// ---- The pages (Heritage Grove, Studio Square): its script is joined from its src/ as its tools/build.mjs joins
// it, each .js file as it's written (what <dir>/patches.js is written against), after checking that, minified as there, it's
// scene.html's own, so what's built is scene.html. Then the patches (script "html": in scene.html's markup), the CSS the scenes
// share before its </head>, and minified again. A readable copy is written to unminified/<story>.html. Its notice (an MIT
// License, for mit) stays at the top of its markup.
const minify = async (code) => (await transform(code, { loader: 'js', minify: true, target: 'es2022', legalComments: 'none' })).code.trim();
// The Scene Builder's shared navigation (world/scene-nav.js), for the pages that load it
const SCENE_NAV = (await minify(read(GOALS, 'world/scene-nav.js'))).replace(/<\/script/gi, '<\\/script');
const JOIN = {
  // src/*.wgsl (comments and spaces taken out) as WGSL, then src/*.js
  wgsl: (srcDir) => {
    const files = readdirSync(srcDir).sort(), wgsl = {}, minWgsl = (s) => s.replace(/\/\/[^\n]*/g, '').replace(/\s+/g, ' ').replace(/\s*([{}();,:=])\s*/g, '$1').trim();
    for (const f of files) if (f.endsWith('.wgsl')) wgsl[f.replace('.wgsl', '')] = minWgsl(read(srcDir, f));
    const js = `(()=>{"use strict";\nconst WGSL=${JSON.stringify(wgsl)};\n${files.filter((f) => f.endsWith('.js')).map((f) => `// ---- ${f}\n` + read(srcDir, f)).join('\n')}\n})();`;
    return { js, built: js, ship: (code) => code };
  },
  // src/NN-*.js, the shaders inside them, whose spaces are taken out only for the minified page
  js: (srcDir) => {
    const shrink = (s) => s.replace(/(const (?:UDECL|WCOMMON|WSCENE|WPOST) = (?:\w+ \+ )?)`([\s\S]*?)`/g, (_, h, w) => h + '`' + w.replace(/\n\s*/g, '\n').replace(/[ \t]*([{}(),;:=<>+\-*/&|!?])[ \t]*/g, '$1') + '`');
    const js = `(()=>{${readdirSync(srcDir).filter((f) => /^\d\d-.*\.js$/.test(f)).sort().map((f) => `// ---- ${f} ----\n` + read(srcDir, f)).join('\n')}\n})();`;
    return { js, built: shrink(js), ship: shrink };
  },
};
for (const id of ORDER.filter((id) => EP[id].page)) {
  const { page, src, join, dir, mit } = EP[id], html = read(GOALS, page, 'scene.html'), doctype = html.search(/<!doctype/i);
  if (mit && (doctype < 0 || !/MIT License/.test(html.slice(0, doctype)))) throw new Error(`${id}: ${page}/scene.html has no MIT License above its <!doctype>`);
  const o = html.indexOf('<script>'), c = html.indexOf('</script>', o);
  if (o < 0 || c < 0 || html.indexOf('<script', c) >= 0) throw new Error(`${id}: ${page}/scene.html should have one inline <script>, at the end of its body`);
  if (!JOIN[join]) throw new Error(`${id}: join is ${join}, not one of ${Object.keys(JOIN).join(', ')}`);
  let { js, built, ship } = JOIN[join](path.join(GOALS, src, 'src'));
  if (await minify(built) !== html.slice(o + 8, c).trim()) throw new Error(`${id}: ${src}/src isn't what ${page}/scene.html was built from. Run node tools/build.mjs in ${src} (and copy its page to ${page}/scene.html), or change src back.`);
  let before = html.slice(0, o);
  writeFileSync(path.join(UNMINIFIED, id + '.html'), `<!-- Made by build-goals.mjs from ${page}/scene.html's src, readably. Each build overwrites it: change its src, or ${dir}/patches.js. -->\n${before}<script>\n${js}\n</script>${html.slice(c + 9)}`);
  // its patches.js imports goals/patch.js by a path from where it's kept (grove's from ~/GitHub/buzz): it's this one's
  const text = read(path.resolve(here, dir, 'patches.js')).replace(/(from\s*['"])[^'"]*\bpatch\.js(['"])/g, (_, a, b) => a + pathToFileURL(path.join(here, 'goals/patch.js')).href + b);
  const { default: patches } = await import('data:text/javascript,' + encodeURIComponent(text));
  for (const p of patches) {
    const n = count(p.script === 'html' ? before : js, p.find);
    if (n !== 1) throw new Error(`${id} patch "${p.why}": found ${n} times in its ${p.script === 'html' ? 'markup' : 'script'}, not once. See ${dir}/patches.js and unminified/${id}.html.`);
    if (p.script === 'html') before = before.replace(p.find, p.replace); else js = js.replace(p.find, p.replace);
  }
  const head = before.indexOf('</head>');
  if (head < 0) throw new Error(`${id}: </head> not found in ${page}/scene.html`);
  before = before.slice(0, head) + sceneCss + before.slice(head);
  const code = (await minify(ship(js))).replace(/<\/script/gi, '<\\/script');
  // A scene from the Scene Builder loads the shared navigation, world/scene-nav.js, by a <script src> before its own: here
  // that tag is taken out and the file inlined as a script of its own, just before the scene's (after nav.js, as the other
  // scripts the page is given are: the plugin's page fetches nothing from the site)
  const navTag = /<script src="\/project\/goals\/world\/scene-nav\.js"><\/script>/, navs = count(before, navTag);
  if (navs > 1) throw new Error(`${id}: ${page}/scene.html loads world/scene-nav.js ${navs} times`);
  if (navs) worlds[id] = { chunks: [before.replace(navTag, ''), '', html.slice(c + 9)], scripts: [SCENE_NAV, code] };
  else worlds[id] = { chunks: [before, html.slice(c + 9)], scripts: [code] };
  console.log(`${id}: ${page}/scene.html, ${patches.length} patch(es), ${(code.length / 1024).toFixed(0)} kB js, readable copy in unminified/${id}.html`);
}

for (const id of ORDER.filter((id) => EP[id].file)) {
  const { file } = EP[id];
  let src = read(here, file);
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
  // 1. Readable: each script printed a statement to a line, and the markup without what's discarded
  for (let k = 0; k < scripts.length; k++) scripts[k] = (await transform(scripts[k], { loader: 'js', charset: 'utf8', legalComments: 'inline' })).code;
  chunks[0] = removeDiscarded(id, chunks[0]);
  const readable = `<!-- Made by build-goals.mjs from ../${file}, readably, without what the Goals plugin discards. Each build overwrites it: change ${file}, or goals/${id}/patches.js. -->\n`
    + chunks.map((c, k) => c + (k < scripts.length ? '<script>\n' + scripts[k] + '</script>' : '')).join('');
  writeFileSync(path.join(UNMINIFIED, file), readable);
  // 2. The patches (goals/<story>/patches.js), each found exactly once
  const patchFile = path.join(here, 'goals', id, 'patches.js');
  if (existsSync(patchFile)) {
    const { default: patches } = await import(pathToFileURL(patchFile).href);
    for (const p of patches) {
      const k = p.script ?? 0, n = count(scripts[k], p.find);
      if (n !== 1) throw new Error(`${id} patch "${p.why}": found ${n} times in script ${k}, not once. Compare unminified/${file} with the last one.`);
      scripts[k] = scripts[k].replace(p.find, p.replace);
    }
    console.log(`${id}: ${patches.length} patch(es)`);
  }
  // 3. The page's other changes: the CSS before its own </head>, and the new keys in its key list (#k): the controls every
  // world shares (world/controls.js, scene.js) and the episodes'
  const head = chunks[0].indexOf('</head>');
  if (head < 0) throw new Error(id + ': </head> not found before the scripts');
  chunks[0] = chunks[0].slice(0, head) + sceneCss + chunks[0].slice(head);
  const keyList = /(<div id=k>[^]*?)(<\/p>\s*<\/div>)/;
  once(chunks[0], keyList, id + ' key list');
  // The arrow keys move where W A S D did, and W A S D turn and tilt, or swapped with Z (world/controls.js keyMode)
  const wasd = /<i><b>W<\/b><b>A<\/b><b>S<\/b><b>D<\/b><\/i>/;
  once(chunks[0], wasd, id + ' W A S D key');
  chunks[0] = chunks[0].replace(wasd, '<i><b>←</b><b>↑</b><b>↓</b><b>→</b></i>');
  chunks[0] = chunks[0].replace(keyList, `$1<i><b>A</b><b>D</b><b>W</b><b>S</b></i>Turn and tilt <i><b>Z</b></i>Swap the arrows and W A S D (hold: only while held) <i><b>Double-click</b></i>Stop all motion and sound <i><b>Shift</b></i>Faster tour and fly-through ${EP[id].flyKey ? '<i><b>F</b></i>Fly-through ' : ''}<i><b>[</b><b>]</b></i>Other episodes <i><b>P</b></i>Episodes <i><b>G</b></i>Goals <i><b>Shift</b><b>T</b></i>Tour all episodes $2`);
  // its cinematic mode is T, as every scene's tour is (nav.js presses its own C for it, which still works)
  once(chunks[0], /<i><b>C<\/b><\/i>Cinematic mode/, id + ' cinematic key');
  chunks[0] = chunks[0].replace('<i><b>C</b></i>Cinematic mode', '<i><b>T</b></i>Cinematic tour');
  // 4. The ring page: NAME = `<!doctype ...` inside one of the scripts
  let ring = null;
  for (let k = 0; k < scripts.length; k++) {
    const code = scripts[k], m = /([A-Za-z_$][\w$]*) = `<!doctype/.exec(code);
    if (!m) continue;
    if (ring) throw new Error(id + ': two ring pages');
    const name = m[1], start = m.index + m[0].length - '`<!doctype'.length;
    let end = start + 1;
    while (code[end] !== '`') end += code[end] === '\\' ? 2 : 1;
    const html = new Function('return `' + code.slice(start + 1, end) + '`')();
    const imap = html.match(/<script type="importmap">[^]*?<\/script>/), mod = html.match(/<script type="module">([^]*?)<\/script>/);
    if (!imap || !mod) throw new Error(id + ': ring scripts not found');
    const shell = html.replace(imap[0], '').replace(mod[0], '');
    let out = code.slice(0, start) + JSON.stringify(shell) + code.slice(end + 1);
    const re = new RegExp('([A-Za-z_$][\\w$]*)\\.srcdoc = ' + name.replace(/\$/g, '\\$') + '(?![\\w$])', 'g');
    if (count(out, re) !== 1) throw new Error(id + ': srcdoc assignment not found exactly once');
    out = out.replace(re, (_, el) => `${el}.srcdoc = ${name}.replace("</body>", '<script src="' + window.RING_URL + '"><\\/script></body>')`);
    scripts[k] = out;
    ring = { mod: mod[1] };
  }
  if (!ring) throw new Error(id + ': ring page not found');
  const r = await build({ stdin: { contents: ring.mod, resolveDir: here, sourcefile: 'ring.js' }, bundle: true, minify: true, format: 'iife', target: 'es2022', write: false, legalComments: 'none' });
  const js = r.outputFiles[0].text, key = createHash('sha1').update(js).digest('hex').slice(0, 8);
  rings[key] = js;
  // 5. Minified again
  for (let k = 0; k < scripts.length; k++) scripts[k] = (await transform(scripts[k], { loader: 'js', minify: true, charset: 'utf8', legalComments: 'none' })).code.replace(/<\/script/gi, '<\\/script');
  worlds[id] = { chunks, scripts, ring: key };
  console.log(`${id}: ${file}, ${chunks.length - 1} script(s), ${(scripts.join('').length / 1024).toFixed(0)} kB js, ring ${key}, readable copy in unminified/${file}`);
}

const q = (x) => JSON.stringify(x).replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const kelp = EP.kelp?.license ? `// Abyssal Garden (the kelp episode) is MIT licensed: its notice is at the top of its script in WORLDS.kelp.\n` : '';
const mits = ORDER.filter((id) => EP[id].mit).map((id) => `// ${EP[id].title} (the ${id} episode) is MIT licensed: its notice is at the top of its page in WORLDS.${id}.chunks[0].\n`).join('');
const pluginJs = `// The Goals plugin, made by build-goals.mjs in worlds-plugin. Don't edit it: each build overwrites it.
${kelp}${mits}const WORLDS = ${q(worlds)};
const RINGS = ${q(rings)};
const NAV = ${q(NAV)};
const ORDER = ${q(ORDER)};
const SAVED = "goals-plugin.world";
export const inject = ["react", "pages"];
// ctx.story, where the host has an address (the site's world page): get() gives { story, tour } from it, set(story) changes it,
// and listen(fn) calls fn(story, tour) when it's changed there. Buzz doesn't have it, so the last episode opens. Buzz's ctx
// throws on reading a name that isn't in inject, and only its own names can be, so it's read in a try.
export function apply(ctx) {
  const React = ctx.react;
  let story = null;
  try { story = ctx.story || null; } catch (e) {}
  ctx.pages.register({
    id: "main",
    title: "Goals",
    primary: true,
    component: function Goals() {
      // which episode, the one before it, and whether the tour goes on there
      const [nav, setNav] = React.useState(() => {
        const asked = story && story.get ? story.get() : {};
        if (asked.story && WORLDS[asked.story]) return { world: asked.story, from: null, tour: !!asked.tour };
        let world = null;
        try { world = localStorage.getItem(SAVED); } catch (e) {}
        return { world: WORLDS[world] ? world : ORDER[0], from: null, tour: false };
      });
      const [src, setSrc] = React.useState(null);
      React.useEffect(() => {
        const urls = [];
        const url = (text) => { const u = URL.createObjectURL(new Blob([text], { type: "text/javascript" })); urls.push(u); return u; };
        const tag = (u) => '<script src="' + u + '"><\\/script>';
        const w = WORLDS[nav.world];
        // runs first in the page: where the ring script is, and which episode this is for the navigation (NAV)
        const boot = (w.ring ? "window.RING_URL=" + JSON.stringify(url(RINGS[w.ring])) + ";" : "") + "window.GOALS_BOOT=" + JSON.stringify(nav) + ";";
        let html = w.chunks[0] + tag(url(boot)) + tag(url(NAV));
        w.scripts.forEach((s, i) => { html += tag(url(s)) + w.chunks[i + 1]; });
        setSrc(html);
        try { localStorage.setItem(SAVED, nav.world); } catch (e) {}
        if (story && story.set) story.set(nav.world);
        return () => urls.forEach((u) => URL.revokeObjectURL(u));
      }, [nav]);
      React.useEffect(() => {
        const on = (e) => { const d = e.data || {}, id = d.buzzWorld; if (id && WORLDS[id]) setNav({ world: id, from: WORLDS[d.goalsFrom] ? d.goalsFrom : null, tour: !!d.goalsTour }); };
        window.addEventListener("message", on);
        const off = story && story.listen ? story.listen((id, tour) => { if (WORLDS[id]) setNav((n) => (n.world === id && !tour ? n : { world: id, from: n.world === id ? null : n.world, tour: !!tour })); }) : null;
        return () => { window.removeEventListener("message", on); if (off) off(); };
      }, []);
      if (!src) return null;
      return React.createElement("iframe", {
        key: nav.world,
        srcDoc: src,
        title: "Goals",
        allow: "fullscreen; autoplay; gamepad",
        style: { border: 0, width: "100%", height: "100%", minHeight: "100vh", display: "block", background: "#000" },
      });
    },
  });
}
`;
const dir = path.join(here, 'goals-plugin');
mkdirSync(dir, { recursive: true });
const titles = ORDER.map((id) => EP[id].title);
const manifest = { id: 'northstar.goals', name: 'Goals', apiVersion: 1, description: `WebGPU episodes for Project Goals, each a goal's world: ${titles.slice(0, -1).join(', ')} and ${titles.at(-1)}. With the goals menu, an Episodes tab and a tour of them all.` };
// Buzz skips a folder whose manifest breaks its rules, and says "No built plugins found"
for (const [field, max] of [['name', 80], ['description', 280]]) {
  const bytes = Buffer.byteLength(manifest[field]);
  if (!bytes || bytes > max || /[\u0000-\u001f\u007f]/.test(manifest[field])) throw new Error(`manifest.json ${field} is ${bytes} bytes: Buzz takes 1 to ${max}, without control characters`);
}
writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
if (Buffer.byteLength(pluginJs) > 8 * 1024 * 1024) throw new Error('plugin.js is over 8 MiB, the most Buzz takes');
writeFileSync(path.join(dir, 'plugin.js'), pluginJs);
console.log(`goals-plugin/plugin.js: ${(pluginJs.length / 1024).toFixed(0)} kB, ${Object.keys(rings).length} distinct ring bundle(s)`);
writeFileSync(SITE_COPY, pluginJs);
console.log('copied to ' + path.relative(here, SITE_COPY));

// ---- Each scene on its own, for its goal's folder on the site (world/<key>/<story>.js, shown by that folder's index.html):
// the episode in an iframe in #fullscreen, as in the plugin. Going to another episode opens its page (its folder), and the
// tour of them all goes on in the world page (the plugin). Its "Wooden Arrow Ring" is world/goals-ring.js, shared.
const PAGES = Object.fromEntries(ORDER.map((id) => [id, `../${EP[id].key}/`]));
const ringKeys = [...new Set(ORDER.filter((id) => EP[id].file).map((id) => worlds[id].ring))];
if (ringKeys.length !== 1) throw new Error(`The scenes have ${ringKeys.length} ring bundles: world/goals-ring.js is one of them`);
const ringFile = path.join(GOALS, 'world/goals-ring.js');
writeFileSync(ringFile, `// The scenes' "Wooden Arrow Ring" (three.js and its page's module), made by build-goals.mjs in worlds-plugin: don't edit it.\n` + rings[ringKeys[0]]);
for (const id of ORDER.filter((id) => EP[id].kind === 'scene')) {
  const { ring, ...world } = worlds[id], out = path.join(GOALS, 'world', EP[id].key, id + '.js');
  if (!existsSync(path.dirname(out))) throw new Error(`${id}: no folder for it on the site, world/${EP[id].key}/`);
  const js = `// ${EP[id].title}, the ${id} episode of the Goals plugin on its own, for this folder's index.html: made by build-goals.mjs in
// worlds-plugin from ${EP[id].file ? 'its ' + EP[id].file : EP[id].page + '/scene.html'} (npm run build:goals). Don't edit it: each build overwrites it.
// It shows the scene in an iframe in #fullscreen (or the page), with ../goals-ring.js for its "Wooden Arrow Ring". Going to
// another episode opens that one's page, in its goal's folder, and the tour of them all goes on in the world page (../).
(() => {
  const STORY = ${q(id)}, TITLE = ${q(EP[id].title)}, PAGES = ${q(PAGES)};
  const WORLD = ${q(world)};
  const NAV = ${q(NAV)};
  const script = document.currentScript, at = (p) => new URL(p, script.src).href;
  function start() {
    const url = (text) => URL.createObjectURL(new Blob([text], { type: "text/javascript" }));
    const tag = (u) => '<script src="' + u + '"><\\/script>';
    const boot = "window.RING_URL=" + JSON.stringify(at("../goals-ring.js")) + ";window.GOALS_BOOT=" + JSON.stringify({ world: STORY, from: null, tour: false, site: location.origin }) + ";";
    let html = WORLD.chunks[0] + tag(url(boot)) + tag(url(NAV));
    WORLD.scripts.forEach((s, i) => { html += tag(url(s)) + WORLD.chunks[i + 1]; });
    const frame = document.createElement("iframe");
    Object.assign(frame, { className: "goals-scene", title: TITLE, allow: "fullscreen; autoplay; gamepad", srcdoc: html });
    (document.getElementById("fullscreen") || document.body).append(frame);
    frame.addEventListener("load", () => frame.focus(), { once: true }); // its keys work at once
    addEventListener("message", (e) => {
      const d = e.data || {}, to = d.buzzWorld;
      if (e.source !== frame.contentWindow || !PAGES[to]) return;
      location.href = d.goalsTour ? at("../#story=" + to + "&tour=1") : at(PAGES[to]);
    });
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", start); else start();
})();
`;
  writeFileSync(out, js);
  console.log(`${id}: ${path.relative(here, out)}, ${(js.length / 1024).toFixed(0)} kB`);
}
console.log(`${path.relative(here, ringFile)}: ${(rings[ringKeys[0]].length / 1024).toFixed(0)} kB`);
