// Draws floorplan.svg, City Holiday Celebrations' map, from OpenStreetMap: a kilometer around Studio Square every way, with
// building footprints (Georgia Tech's in brick, as on the energy map), roads by class with the major ones named, paths, parking,
// green space, and the land beyond the scene's own circle a little darker.
// Data © OpenStreetMap contributors (ODbL 1.0), https://www.openstreetmap.org/copyright
//
//   node goals/economy/floorplan.mjs             fetches the area from the OSM API (in four tiles), then writes the file
//   node goals/economy/floorplan.mjs map.json    uses a saved copy of that answer instead
//   node goals/economy/floorplan.mjs --save map.json    fetches, keeps the answer there, and writes the file
//
// The viewBox is in the scene's meters (origin the square's middle, +X east, +Z south), so the shared panel (panels.js) pins its
// viewpoints with no conversion. The scene places Tech Square by energy's map, 4 m a unit from 33.77688° N, 84.3912° W, moved by
// M = (ux, uz) => [(ux - 38) * 4, (uz + 8.5) * 4] (builder/atlanta-city-holiday-celebrations-scene/src/40-world.js).
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const { osm, drawPlan } = await import(pathToFileURL(path.resolve(here, '../../../cloudroot/project/goals/world/osm-plan.mjs')).href);

const LAT0 = 33.77688, LON0 = -84.3912, X0 = -152, Z0 = 34; // the square's middle is 152 m east and 34 m north of that origin
const MX = 111320 * Math.cos(LAT0 * Math.PI / 180), MZ = 110574;
const project = (lat, lon) => [(lon - LON0) * MX + X0, -(lat - LAT0) * MZ + Z0];
const unproject = (x, z) => [LAT0 - (z - Z0) / MZ, LON0 + (x - X0) / MX];
const R = 1000, VIEW = [-R, -R, 2 * R, 2 * R];

const args = process.argv.slice(2), save = args[0] === '--save' ? args[1] : null, file = save ? null : args[0];
const data = await osm(VIEW, unproject, { file, tiles: 2, pad: 60 });
if (save) await writeFile(save, JSON.stringify(data));

const { svg, stats } = drawPlan(data, {
  project, view: VIEW, unit: 1, made: 'goals/economy/floorplan.mjs in worlds-plugin',
  title: 'City Holiday Celebrations floorplan: Tech Square and Midtown Atlanta',
  label: 'Map of Tech Square and Midtown Atlanta, a kilometer around Studio Square: buildings, streets and their names',
  campus: true, rx: 0, credit: false, text: 24, bar: 200, mark: 10, districtSize: 30, blocks: /^(motorway|trunk|primary|secondary)/,
  tol: 3, sidewalks: false, minPath: 25, lanes: false, // small enough for the bundles that carry every world's map
  districts: [['GEORGIA TECH', -560, -330], ['MIDTOWN', 560, -230], ['HOME PARK', -560, -820], ['ATLANTIC STATION', -400, -930]],
  mask: { x: 0, z: 0, r: 150, opacity: .3 },
});
await writeFile(path.join(here, 'floorplan.svg'), svg);
console.log(`floorplan.svg: ${(svg.length / 1024).toFixed(0)} KB, ${stats}`);
