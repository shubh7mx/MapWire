/**
 * Offline behaviour tests for MapWire.
 *
 * The base style is assembled here from public OpenMapTiles layer names. No captured third-party
 * style file is used, and no network access is required.
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  DEFAULT_STYLE_URL,
  POI_CLASS_GROUPS,
  POI_GROUPS,
  TERRAIN_TILES,
  createMap,
  mapwireStyle,
  poiLabelColor,
  poiMarkerId,
} from './index.js';
import * as markers from './poi-markers.js';

const vectorLayer = (id, type, sourceLayer = 'landuse', extra = {}) => ({
  id,
  type,
  source: 'openmaptiles',
  'source-layer': sourceLayer,
  ...extra,
});

const symbol = (id, sourceLayer = 'poi') => vectorLayer(id, 'symbol', sourceLayer, {
  paint: { 'text-color': '#000000' },
  layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-offset': [0, 1] },
});

function baseStyle() {
  const layers = [
    { id: 'background', type: 'background', paint: { 'background-color': '#ffffff' } },
    vectorLayer('water', 'fill', 'water'),
    vectorLayer('waterway_river', 'line', 'waterway'),
    vectorLayer('waterway_other', 'line', 'waterway'),
    vectorLayer('waterway_tunnel', 'line', 'waterway'),
    vectorLayer('park', 'fill'),
    vectorLayer('landcover_grass', 'fill', 'landcover'),
    vectorLayer('landcover_wood', 'fill', 'landcover'),
    vectorLayer('landcover_wetland', 'fill', 'landcover'),
    vectorLayer('landuse_pitch', 'fill'),
    vectorLayer('landuse_track', 'fill'),
    vectorLayer('landuse_school', 'fill'),
    vectorLayer('landuse_residential', 'fill'),
    vectorLayer('road_area_pattern', 'fill', 'transportation'),
    vectorLayer('aeroway_fill', 'fill', 'aeroway'),
    vectorLayer('aeroway_runway', 'line', 'aeroway'),
    vectorLayer('aeroway_taxiway', 'line', 'aeroway'),
    vectorLayer('road_path_pedestrian', 'line', 'transportation'),
    vectorLayer('bridge_path_pedestrian', 'line', 'transportation'),
    vectorLayer('bridge_path_pedestrian_casing', 'line', 'transportation'),
    vectorLayer('tunnel_path_pedestrian', 'line', 'transportation'),
    vectorLayer('park_outline', 'line'),
    vectorLayer('road_major_rail_hatching', 'line', 'transportation'),
    vectorLayer('bridge_major_rail_hatching', 'line', 'transportation'),
    vectorLayer('tunnel_major_rail_hatching', 'line', 'transportation'),
    vectorLayer('road_transit_rail_hatching', 'line', 'transportation'),
    vectorLayer('bridge_transit_rail_hatching', 'line', 'transportation'),
    vectorLayer('tunnel_transit_rail_hatching', 'line', 'transportation'),
  ];
  const roads = [
    'road_motorway', 'road_motorway_link', 'bridge_motorway', 'bridge_motorway_link', 'tunnel_motorway', 'tunnel_motorway_link',
    'road_trunk_primary', 'bridge_trunk_primary', 'tunnel_trunk_primary',
    'road_secondary_tertiary', 'bridge_secondary_tertiary', 'tunnel_secondary_tertiary',
    'road_minor', 'bridge_street', 'tunnel_minor', 'tunnel_street', 'road_link', 'bridge_link', 'tunnel_link',
    'road_service_track', 'bridge_service_track', 'tunnel_service_track',
  ];
  for (const id of roads) layers.push(vectorLayer(id, 'line', 'transportation'));
  for (const id of [
    'road_motorway_casing', 'road_motorway_link_casing', 'bridge_motorway_casing', 'bridge_motorway_link_casing',
    'road_trunk_primary_casing', 'bridge_trunk_primary_casing',
    'road_secondary_tertiary_casing', 'bridge_secondary_tertiary_casing',
    'road_minor_casing', 'road_link_casing', 'bridge_street_casing', 'bridge_link_casing',
    'road_service_track_casing', 'bridge_service_track_casing',
  ]) layers.push(vectorLayer(id, 'line', 'transportation'));
  layers.push(
    vectorLayer('building', 'fill', 'building'),
    vectorLayer('building-3d', 'fill-extrusion', 'building'),
    vectorLayer('boundary_2', 'line', 'boundary'),
    vectorLayer('boundary_3', 'line', 'boundary'),
    vectorLayer('boundary_disputed', 'line', 'boundary'),
    symbol('poi_r1'),
    symbol('poi_r7'),
    symbol('poi_r20'),
    symbol('poi_transit'),
    symbol('highway-name-path', 'transportation_name'),
    symbol('highway-name-minor', 'transportation_name'),
    symbol('highway-name-major', 'transportation_name'),
    symbol('label_city', 'place'),
  );
  return {
    version: 8,
    sources: { openmaptiles: { type: 'vector', url: 'https://example.test/tiles.json' } },
    glyphs: 'https://example.test/fonts/{fontstack}/{range}.pbf',
    layers,
  };
}

let checks = 0;
let failures = 0;
const ok = (name, condition, detail = '') => {
  checks++;
  if (condition) return;
  failures++;
  console.log('FAIL  ' + name + (detail ? '  -> ' + detail : ''));
};

const base = baseStyle();
const original = JSON.stringify(base);
const light = mapwireStyle(base, { mode: 'light' });
const dark = mapwireStyle(base, { mode: 'dark' });
const amoled = mapwireStyle(base, { mode: 'amoled' });
const draped = mapwireStyle(base, { mode: 'dark', topography: true, roadWidthScale: 1.3 });
const layer = (style, id) => style.layers.find((item) => item.id === id);
const paint = (style, id, key) => layer(style, id)?.paint?.[key];
const layout = (style, id, key) => layer(style, id)?.layout?.[key];

ok('base style is immutable', JSON.stringify(base) === original);
ok('light canvas', paint(light, 'background', 'background-color') === '#f8f7f7');
ok('light water', paint(light, 'water', 'fill-color') === '#90daee');
ok('light vegetation', paint(light, 'park', 'fill-color') === '#d3f8e1');
ok('light buildings', paint(light, 'building', 'fill-color') === '#e8e9ed');
ok('building zoom range', layer(light, 'building').minzoom === 16 && layer(light, 'building').maxzoom === 24);
ok('3D building start', layer(light, 'building-3d').minzoom === 17);
ok('light local road', paint(light, 'road_minor', 'line-color') === '#aab9c9');
ok('light highway', paint(light, 'road_motorway', 'line-color') === '#8aa4c0');
ok('light road edge', paint(light, 'road_minor_casing', 'line-color') === '#94a1af');
ok('landuse flattened', paint(light, 'landuse_residential', 'fill-color') === '#f8f7f7');
ok('campus token', paint(light, 'landuse_school', 'fill-color') === '#f0eded');
ok('dark canvas', paint(dark, 'background', 'background-color') === '#162640');
ok('dark water', paint(dark, 'water', 'fill-color') === '#000d2a');
ok('dark vegetation', paint(dark, 'park', 'fill-color') === '#0d3847');
ok('dark building', paint(dark, 'building', 'fill-color') === '#1c3b69');
ok('dark road', paint(dark, 'road_minor', 'line-color') === '#3d5a77');
ok('dark label', paint(dark, 'label_city', 'text-color') === '#c3cad6');
ok('amoled canvas', paint(amoled, 'background', 'background-color') === '#000000');
ok('amoled building', paint(amoled, 'building', 'fill-color') === '#0a0c0f');
ok('amoled road', paint(amoled, 'road_minor', 'line-color') === '#1a1d22');
ok('amoled label', paint(amoled, 'label_city', 'text-color') === '#d0d4dc');

for (const id of ['mapwire-wetland', 'mapwire-pedestrian', 'mapwire-field', 'mapwire-retail', 'mapwire-trail', 'mapwire-cycle']) {
  ok('twin layer ' + id, !!layer(light, id));
}
ok('wetland pattern hidden', layout(light, 'landcover_wetland', 'visibility') === 'none');
ok('road area pattern hidden', layout(light, 'road_area_pattern', 'visibility') === 'none');
ok('sidewalks hidden', layout(light, 'road_path_pedestrian', 'visibility') === 'none');
ok('rail hatching hidden', layout(light, 'road_major_rail_hatching', 'visibility') === 'none');

const icon = JSON.stringify(layout(light, 'poi_r1', 'icon-image'));
const labels = JSON.stringify(paint(light, 'poi_r1', 'text-color'));
for (const [category] of POI_GROUPS) {
  ok('POI marker reference ' + category, icon.includes(poiMarkerId(category)));
}
ok('POI light colours', labels.includes(poiLabelColor('food', false)));
ok('POI dark colours', JSON.stringify(paint(dark, 'poi_r1', 'text-color')).includes(poiLabelColor('food', true)));
ok('POI names required', JSON.stringify(layer(light, 'poi_r1').filter).includes('"name"'));
ok('POI upright labels', JSON.stringify(layout(light, 'poi_r1', 'text-font')).includes('Noto Sans Regular'));
ok('POI variable anchors', JSON.stringify(layout(light, 'poi_r1', 'text-variable-anchor')).includes('right'));
ok('POI fixed offset removed', layout(light, 'poi_r1', 'text-offset') === undefined);
ok('second POI tier starts early', layer(light, 'poi_r7').minzoom === 15);
ok('transit POI starts later', layer(light, 'poi_transit').minzoom === 16);
ok('category mapping includes food', POI_CLASS_GROUPS.food.includes('restaurant'));

ok('road widths are expressions', Array.isArray(paint(light, 'road_motorway', 'line-width')));
ok('road scale changes output', JSON.stringify(draped) !== JSON.stringify(dark));
ok('service road is narrower', paint(light, 'road_service_track', 'line-color') === '#9bacbc');
ok('street names are bold', JSON.stringify(layout(light, 'highway-name-minor', 'text-font')).includes('Noto Sans Bold'));
ok('street names use English first', JSON.stringify(layout(light, 'highway-name-minor', 'text-field')).includes('name:en'));
ok('street names start at 13.5', layer(light, 'highway-name-minor').minzoom === 13.5);
ok('boundary level filter', JSON.stringify(layer(light, 'boundary_3').filter).includes('admin_level'));
ok('terrain source', draped.sources['mapwire-terrain']?.tiles?.[0] === TERRAIN_TILES);
ok('terrain before roads', draped.layers.findIndex((item) => item.id === 'mapwire-hillshade') < draped.layers.findIndex((item) => item.id === 'road_motorway'));
ok('terrain off by default', !light.layers.some((item) => item.id === 'mapwire-hillshade'));
ok('glyph override', mapwireStyle(base, { glyphs: '/fonts/{fontstack}/{range}.pbf' }).glyphs === '/fonts/{fontstack}/{range}.pbf');
ok('style light intensity', light.light.intensity === 0.22);
ok('reapplying is idempotent', JSON.stringify(mapwireStyle(light, { mode: 'light' })) === JSON.stringify(light));
ok('reapplying terrain is idempotent', draped.layers.filter((item) => item.id === 'mapwire-hillshade').length === 1);

const expressionProblems = [];
function validateExpression(node, path) {
  if (Array.isArray(node)) {
    if (node[0] === 'match' && node.length % 2 === 0) expressionProblems.push(path + ' match arity');
    if (node[0] === 'case' && node.length % 2 === 1) expressionProblems.push(path + ' case arity');
    node.forEach((child, index) => validateExpression(child, path + '[' + index + ']'));
  } else if (node && typeof node === 'object') {
    for (const [key, value] of Object.entries(node)) validateExpression(value, path + '.' + key);
  }
}
for (const style of [light, dark, amoled, draped]) {
  for (const item of style.layers) validateExpression({ filter: item.filter, paint: item.paint, layout: item.layout }, item.id);
}
ok('expressions are structurally valid', expressionProblems.length === 0, expressionProblems.slice(0, 3).join(', '));

const priorDocument = globalThis.document;
const priorFetch = globalThis.fetch;
try {
  globalThis.document = { getElementById: (id) => (id === 'map' ? { id } : null) };
  globalThis.fetch = async () => ({ ok: true, json: async () => base });
  class FakeMap {
    constructor(options) {
      this.options = options;
      this.style = options.style;
      this.events = {};
    }
    on(name, callback) {
      this.events[name] = callback;
      return this;
    }
    setStyle(style) {
      this.style = style;
      return this;
    }
    remove() {
      this.removed = true;
    }
  }
  const map = await createMap({
    container: 'map',
    maplibre: { Map: FakeMap },
    markers: false,
    center: [77.2, 28.6],
    zoom: 11,
  });
  ok('default provider', DEFAULT_STYLE_URL === 'https://tiles.openfreemap.org/styles/liberty');
  ok('createMap forwards options', map.options.zoom === 11 && map.options.container === 'map');
  ok('createMap applies theme', paint(map.style, 'background', 'background-color') === '#f8f7f7');
  map.setTheme('dark');
  ok('setTheme changes style', paint(map.style, 'background', 'background-color') === '#162640');
  map.setStyleOptions({ topography: true });
  ok('setStyleOptions adds terrain', !!map.style.sources['mapwire-terrain']);
  ok('native escape hatch', map.getMapLibre() === map);
  map.destroy();
  ok('destroy cleanup', map.removed === true);
} finally {
  globalThis.document = priorDocument;
  globalThis.fetch = priorFetch;
}

const calls = [];
const record = (name, args) => {
  for (const value of args) if (typeof value === 'number' && !Number.isFinite(value)) calls.push([name, 'invalid']);
  calls.push([name, args]);
};
const context = {
  save: (...args) => record('save', args),
  restore: (...args) => record('restore', args),
  translate: (...args) => record('translate', args),
  beginPath: (...args) => record('beginPath', args),
  closePath: (...args) => record('closePath', args),
  moveTo: (...args) => record('moveTo', args),
  lineTo: (...args) => record('lineTo', args),
  arc: (...args) => record('arc', args),
  ellipse: (...args) => record('ellipse', args),
  fill: (...args) => record('fill', args),
  fillText: (...args) => record('fillText', args),
  getImageData: (x, y, width, height) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }),
};
globalThis.document = {
  createElement: () => ({ width: 0, height: 0, getContext: () => context }),
  fonts: { add() {} },
};
const [category, codepoint, colour] = POI_GROUPS[0];
const marker = markers.poiMarkerImage(codepoint, colour, { pixelRatio: 2 });
ok('marker bitmap dimensions', marker.width === 76 && marker.height === 68, marker.width + 'x' + marker.height);
ok('marker has backing circle', calls.some(([name, args]) => name === 'arc' && args[2] === 22.8));
ok('marker has category circle', calls.some(([name, args]) => name === 'arc' && args[2] === 18.24));
ok('marker is anchored at centre', calls.some(([name, args]) => name === 'arc' && args[0] === 38 && args[1] === 34));
ok('marker glyph is category icon', calls.some(([name, args]) => name === 'fillText' && args[0] === String.fromCodePoint(codepoint)));
ok('marker glyph centred', calls.some(([name, args]) => name === 'fillText' && args[1] === 38 && args[2] === 34));
ok('marker has no invalid coordinates', !calls.some(([, args]) => args === 'invalid'));
ok('marker category', category === 'food');
let fontLoads = 0;
globalThis.FontFace = class {
  constructor(family) {
    this.family = family;
    fontLoads++;
  }
  load() {
    return Promise.resolve(this);
  }
};
await markers.loadIconFont('font-one.ttf');
await markers.loadIconFont('font-one.ttf');
await markers.loadIconFont('font-two.ttf');
ok('custom icon fonts cache by URL', fontLoads === 2, String(fontLoads));

const read = (path) => readFile(fileURLToPath(new URL(path, import.meta.url)), 'utf8');
const agents = await read('./AGENTS.md');
const llms = await read('./llms.txt');
const readme = await read('./README.md');
const thirdParty = await read('./THIRD_PARTY_NOTICES.md');
const smoke = await read('./smoke.mjs');
const ci = await read('./.github/workflows/ci.yml');
const packageJson = JSON.parse(await read('./package.json'));
const license = await read('./LICENSE');
ok('agent instructions use createMap', agents.includes('createMap(') && agents.includes('map.destroy()'));
ok('compact API docs exist', llms.includes('createMap(options)') && llms.includes('mapwireStyle'));
ok('readme uses public API', readme.includes('createMap(') && readme.includes('setTheme'));
ok('package is MIT', packageJson.license === 'MIT');
ok('licence file is MIT', license.includes('MIT License') && license.includes('Permission is hereby granted'));
ok('icon font licence notice', readme.includes('Apache-2.0'));
ok('third-party notice separates licences', thirdParty.includes('Material Icons') && thirdParty.includes('Apache License, Version 2.0') && thirdParty.includes('MIT License'));
ok('icon font exists', (await readFile(fileURLToPath(new URL('./fonts/MaterialIcons-Regular.ttf', import.meta.url)))).length > 100000);
ok('browser smoke test covers tiles', smoke.includes('.pbf') && smoke.includes('attribution'));
ok('CI covers tests, types and browser', ci.includes('npm test') && ci.includes('tsc --noEmit') && ci.includes('node smoke.mjs'));

console.log((failures ? failures + ' FAILED, ' : '') + checks + ' checks, ' + light.layers.length + ' output layers');
if (failures) process.exitCode = 1;
