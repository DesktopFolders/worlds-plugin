// Saves a scene's floorplan, drawn in the page from the scene itself (goals/scene.js floorplan()), as goals/<story>/floorplan.svg.
//   npm run plans, then in the episode's console (preview.html):
//   await fetch("http://localhost:8766/" + GOALS_BOOT.world, { method: "POST", body: await GoalsEpisodes.floorplan() })
// It listens on this computer only, and writes nothing but those three files.
import { createServer } from 'node:http';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url)), STORIES = ['canopy', 'meridian', 'mars', 'economy'];
createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const story = req.url.slice(1);
  if (req.method !== 'POST') { res.end(); return; }
  if (!STORIES.includes(story)) { res.statusCode = 404; res.end('Not a scene: ' + story); return; }
  let body = '';
  req.on('data', (c) => { body += c; if (body.length > 2e6) req.destroy(); });
  req.on('end', () => {
    if (!body.startsWith('<svg')) { res.statusCode = 400; res.end('Not an SVG'); return; }
    writeFileSync(path.join(here, story, 'floorplan.svg'), body);
    console.log(`goals/${story}/floorplan.svg: ${body.length} bytes`); res.end('saved');
  });
}).listen(8766, '127.0.0.1', () => console.log('Saving floorplans on http://localhost:8766'));
