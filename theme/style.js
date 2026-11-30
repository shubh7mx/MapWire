import { paletteFor } from './palette.js';
import { POI_CLASS_GROUPS, poiLabelColor, poiMarkerId } from './poi-categories.js';

export const TERRAIN_TILE_URL = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png';

const group = (...items) => items;

const ROAD_GROUPS = {
  highway: {
    metres: 22, singleCarriageway: 13, cap: 60,
    fills: group('road_motorway', 'road_motorway_link', 'bridge_motorway', 'bridge_motorway_link', 'tunnel_motorway', 'tunnel_motorway_link'),
  },
  arterial: {
    metres: 17, singleCarriageway: 11, cap: 50,
    fills: group('road_trunk_primary', 'bridge_trunk_primary', 'tunnel_trunk_primary'),
  },
  secondary: {
    metres: 13, singleCarriageway: 9, cap: 42,
    fills: group('road_secondary_tertiary', 'bridge_secondary_tertiary', 'tunnel_secondary_tertiary'),
  },
  local: {
    metres: 10, singleCarriageway: 10, cap: 34,
    fills: group('road_minor', 'bridge_street', 'tunnel_minor', 'tunnel_street', 'road_link', 'bridge_link', 'tunnel_link'),
  },
  service: {
    metres: 3.5, singleCarriageway: 3.5, cap: 14,
    fills: group('road_service_track', 'bridge_service_track', 'tunnel_service_track'),
  },
};

const METRES_PER_PIXEL_AT_ZOOM_ZERO = 78271.517 * Math.cos((40 * Math.PI) / 180);
const twinIds = new Set();
const roadEdgeIds = new Set([
  'road_motorway_casing', 'road_motorway_link_casing', 'bridge_motorway_casing', 'bridge_motorway_link_casing',
  'road_trunk_primary_casing', 'bridge_trunk_primary_casing',
  'road_secondary_tertiary_casing', 'bridge_secondary_tertiary_casing',
  'road_minor_casing', 'road_link_casing', 'bridge_street_casing', 'bridge_link_casing',
  'road_service_track_casing', 'bridge_service_track_casing',
]);

function layerById(style, id) {
  return (style.layers ?? []).find((layer) => layer.id === id);
}

function patchPaint(style, id, values) {
  const layer = layerById(style, id);
  if (layer) layer.paint = { ...(layer.paint ?? {}), ...values };
}

function patchLayout(style, id, values) {
  const layer = layerById(style, id);
  if (!layer) return;
  const next = { ...(layer.layout ?? {}), ...values };
  for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key];
  layer.layout = next;
}

function hide(style, id) {
  patchLayout(style, id, { visibility: 'none' });
}

function setRange(style, id, minzoom, maxzoom) {
  const layer = layerById(style, id);
  if (!layer) return;
  if (minzoom != null) layer.minzoom = minzoom;
  if (maxzoom != null) layer.maxzoom = maxzoom;
}

function addNear(style, anchor, layer, position = 'after') {
  const index = (style.layers ?? []).findIndex((item) => item.id === anchor);
  if (index < 0) {
    style.layers.push(layer);
    return;
  }
  style.layers.splice(position === 'before' ? index : index + 1, 0, layer);
}

function interpolate(axis, stops) {
  return ['interpolate', ['linear'], axis, ...stops.flat()];
}

function visibleWidth(metres, cap, zoom, scale) {
  const value = metres * scale;
  return Math.min(cap, Math.max(0, value / (METRES_PER_PIXEL_AT_ZOOM_ZERO / 2 ** zoom)));
}

function baseRoadWidth(kind, zoom) {
  const start = kind === 'local' ? 12.5 : kind === 'service' ? 15.5 : kind === 'highway' ? 5 : 6.5;
  if (zoom <= start) return 0;
  if (kind === 'local') return 0.8 + ((zoom - start) / 7.5) ** 1.18 * 18;
  if (kind === 'service') return 0.6 + ((zoom - start) / 4.5) ** 1.1 * 10;
  if (kind === 'highway') return 0.5 + ((zoom - 5) / 15) ** 1.3 * 22;
  return 0.7 + ((zoom - start) / 13.5) ** 1.25 * 17;
}

function widthExpressions(kind, entry, scale) {
  const fill = [];
  const casing = [];
  for (let zoom = 5; zoom <= 20; zoom += 0.5) {
    const base = baseRoadWidth(kind, zoom);
    const twoWay = Math.max(base, visibleWidth(entry.metres, entry.cap, zoom, scale));
    const oneWay = Math.max(base, visibleWidth(zoom >= 11 ? entry.singleCarriageway : entry.metres, entry.cap, zoom, scale));
    const edge = Math.min(1.2, Math.max(0.5, (zoom - 13) * 0.18));
    const oneway = ['==', ['coalesce', ['get', 'oneway'], 0], 1];
    fill.push([zoom, Math.abs(twoWay - oneWay) < 0.1 ? twoWay : ['case', oneway, oneWay, twoWay]]);
    casing.push([zoom, Math.abs(twoWay - oneWay) < 0.1 ? twoWay + edge : ['case', oneway, oneWay + edge, twoWay + edge]]);
  }
  return { fill: interpolate(['zoom'], fill), casing: interpolate(['zoom'], casing) };
}

function casingId(fillId) {
  if (fillId === 'bridge_street') return 'bridge_street_casing';
  if (fillId === 'tunnel_street') return 'tunnel_street_casing';
  return fillId + '_casing';
}

function vectorSource(style) {
  const sources = style.sources ?? {};
  if (sources.openmaptiles) return 'openmaptiles';
  return Object.keys(sources).find((id) => sources[id]?.type === 'vector');
}

function vectorLayer(source, id, type, sourceLayer, { filter, minzoom, paint, layout } = {}) {
  return {
    id,
    type,
    source,
    'source-layer': sourceLayer,
    ...(filter ? { filter } : {}),
    ...(minzoom != null ? { minzoom } : {}),
    ...(paint ? { paint } : {}),
    ...(layout ? { layout } : {}),
  };
}

function installTwins(style) {
  const source = vectorSource(style);
  if (!source) return;
  const polygon = ['match', ['geometry-type'], ['Polygon', 'MultiPolygon'], true, false];
  const line = ['match', ['geometry-type'], ['LineString', 'MultiLineString'], true, false];
  const classIn = (...classes) => ['match', ['get', 'class'], classes, true, false];

  const layers = [
    ['mapwire-wetland', 'fill', 'landcover', ['==', ['get', 'class'], 'wetland'], 12, null, 'landcover_wetland', 'after'],
    ['mapwire-pedestrian', 'fill', 'transportation', polygon, null, null, 'road_area_pattern', 'after'],
    ['mapwire-field', 'fill', 'landuse', classIn('pitch', 'playground', 'track', 'stadium'), 13, null, 'park', 'after'],
    ['mapwire-retail', 'fill', 'landuse', classIn('commercial', 'retail'), 12, null, 'park', 'after'],
    ['mapwire-trail', 'line', 'transportation', ['all', line, ['==', ['get', 'class'], 'path'], ['match', ['get', 'subclass'], ['path', 'bridleway'], true, false]], 14, 'line', 'road_minor', 'before'],
    ['mapwire-cycle', 'line', 'transportation', ['all', line, ['==', ['get', 'class'], 'path'], ['==', ['get', 'subclass'], 'cycleway']], 14, 'line', 'road_minor', 'before'],
  ];

  for (const [id, type, sourceLayer, filter, minzoom, paintKind, anchor, position] of layers) {
    if (layerById(style, id)) continue;
    const paint = paintKind === 'line'
      ? { 'line-width': interpolate(['zoom'], [[14, 0.5], [16, 1.8], [19, 4]]) }
      : undefined;
    const layout = paintKind === 'line' ? { 'line-cap': 'round' } : undefined;
    addNear(style, anchor, vectorLayer(source, id, type, sourceLayer, { filter, minzoom, paint, layout }), position);
    twinIds.add(id);
  }
  hide(style, 'landcover_wetland');
  hide(style, 'road_area_pattern');
}

function applyBuildings(style, palette) {
  patchPaint(style, 'building', { 'fill-color': palette.building, 'fill-outline-color': palette.buildingEdge });
  setRange(style, 'building', 16, 24);
  patchPaint(style, 'building-3d', {
    'fill-extrusion-color': palette.building,
    'fill-extrusion-opacity': 1,
    'fill-extrusion-vertical-gradient': true,
    'fill-extrusion-height': interpolate(['zoom'], [
      [16, 0],
      [17, ['*', ['coalesce', ['get', 'render_height'], 8], 0.3]],
      [19, ['coalesce', ['get', 'render_height'], 8]],
    ]),
    'fill-extrusion-base': interpolate(['zoom'], [
      [16, 0],
      [17, ['*', ['coalesce', ['get', 'render_min_height'], 0], 0.3]],
      [19, ['coalesce', ['get', 'render_min_height'], 0]],
    ]),
  });
  setRange(style, 'building-3d', 17, null);
}

function applyTerrain(style, palette) {
  const [shadow, highlight, accent, exaggeration] = palette.terrain;
  const terrainPaint = {
    'hillshade-shadow-color': shadow,
    'hillshade-highlight-color': highlight,
    'hillshade-accent-color': accent,
    'hillshade-exaggeration': exaggeration,
  };
  const existing = layerById(style, 'mapwire-hillshade');
  if (existing) {
    existing.paint = { ...(existing.paint ?? {}), ...terrainPaint };
    return;
  }
  style.sources['mapwire-terrain'] = {
    type: 'raster-dem',
    tiles: [TERRAIN_TILE_URL],
    encoding: 'terrarium',
    tileSize: 256,
    maxzoom: 15,
  };
  const firstRoad = style.layers.find((layer) => layer.id.startsWith('road_'));
  addNear(style, firstRoad?.id, {
    id: 'mapwire-hillshade',
    type: 'hillshade',
    source: 'mapwire-terrain',
    maxzoom: 15,
    paint: terrainPaint,
  }, 'before');
}

function applyLand(style, palette) {
  patchPaint(style, 'background', { 'background-color': palette.canvas });
  patchPaint(style, 'water', { 'fill-color': palette.water });
  for (const id of group('waterway_river', 'waterway_other', 'waterway_tunnel')) patchPaint(style, id, { 'line-color': palette.waterLine });
  for (const id of group('park', 'landcover_grass', 'landcover_wood')) patchPaint(style, id, { 'fill-color': palette.vegetation, 'fill-opacity': 1 });
  patchPaint(style, 'mapwire-wetland', { 'fill-color': palette.wetland, 'fill-opacity': 1 });
  patchPaint(style, 'mapwire-field', { 'fill-color': palette.field, 'fill-opacity': 1 });
  patchPaint(style, 'mapwire-retail', { 'fill-color': palette.retail, 'fill-opacity': 1 });
  patchPaint(style, 'mapwire-pedestrian', { 'fill-color': palette.pedestrian });
  patchPaint(style, 'mapwire-trail', { 'line-color': palette.trail });
  patchPaint(style, 'mapwire-cycle', { 'line-color': palette.cycleway });
  patchPaint(style, 'landuse_pitch', { 'fill-color': palette.field, 'fill-opacity': 1 });
  patchPaint(style, 'landuse_track', { 'fill-color': palette.field, 'fill-opacity': 1 });
  patchPaint(style, 'landuse_school', { 'fill-color': palette.campus, 'fill-opacity': 1 });
  patchPaint(style, 'aeroway_fill', { 'fill-color': palette.retail, 'fill-opacity': 1 });
  patchPaint(style, 'aeroway_runway', { 'line-color': palette.road.service });
  patchPaint(style, 'aeroway_taxiway', { 'line-color': palette.road.service });

  const keep = new Set(['park', 'landcover_grass', 'landcover_wood', 'landuse_pitch', 'landuse_track', 'landuse_school']);
  for (const layer of style.layers) {
    if (layer.type !== 'fill' || keep.has(layer.id) || twinIds.has(layer.id)) continue;
    if (layer.id.startsWith('landuse_') || layer.id.startsWith('landcover_')) {
      layer.paint = { ...(layer.paint ?? {}), 'fill-color': palette.canvas, 'fill-opacity': 1 };
    }
  }
}

function applyRoads(style, palette, scale) {
  for (const [kind, entry] of Object.entries(ROAD_GROUPS)) {
    const widths = widthExpressions(kind, entry, scale);
    const colour = kind === 'service' ? palette.road.service : kind === 'highway' ? palette.road.highway : palette.road.local;
    for (const fill of entry.fills) {
      patchPaint(style, fill, { 'line-color': colour, 'line-width': widths.fill });
      patchPaint(style, casingId(fill), { 'line-width': widths.casing });
    }
  }
  for (const layer of style.layers) {
    if (!roadEdgeIds.has(layer.id)) continue;
    const colour = layer.id.includes('service') ? palette.road.edgeService
      : layer.id.includes('minor') || layer.id.includes('street') || layer.id.includes('link') ? palette.road.edgeLocal
        : layer.id.includes('trunk') || layer.id.includes('secondary') ? palette.road.edgeArterial
          : palette.road.edgeHighway;
    layer.paint = { ...(layer.paint ?? {}), 'line-color': colour };
  }
}

function applyLabels(style, palette) {
  for (const layer of style.layers) {
    if (layer.type !== 'symbol') continue;
    layer.paint = {
      ...(layer.paint ?? {}),
      'text-color': palette.text,
      'text-halo-color': palette.halo,
      'text-halo-width': layer.id.startsWith('highway-name') ? 1.8 : 1.1,
    };
  }
  for (const id of group('highway-name-minor', 'highway-name-major')) {
    patchLayout(style, id, {
      'text-font': ['Noto Sans Bold'],
      'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name:latin'], ['get', 'name']],
      'symbol-spacing': interpolate(['zoom'], [[16, 150], [18, 300], [21, 900]]),
    });
  }
  setRange(style, 'highway-name-minor', 13.5, null);
}

function classExpression(value) {
  const expression = ['match', ['get', 'class']];
  for (const [category, classes] of Object.entries(POI_CLASS_GROUPS)) expression.push(classes, value(category));
  expression.push(value('default'));
  return expression;
}

function applyPoi(style, dark, iconSize) {
  const icons = classExpression(poiMarkerId);
  const colours = classExpression((category) => poiLabelColor(category, dark));
  for (const id of group('poi_r1', 'poi_r7', 'poi_r20', 'poi_transit')) {
    const layer = layerById(style, id);
    if (!layer) continue;
    patchLayout(style, id, {
      'icon-image': icons,
      'icon-size': iconSize,
      'symbol-sort-key': ['coalesce', ['get', 'rank'], 999],
      'text-variable-anchor': ['right', 'left', 'top', 'bottom'],
      'text-radial-offset': 1.3,
      'text-justify': 'auto',
      'text-font': ['Noto Sans Regular'],
      'text-anchor': undefined,
      'text-offset': undefined,
    });
    if (!JSON.stringify(layer.filter ?? []).includes('"has","name"')) {
      layer.filter = layer.filter ? ['all', layer.filter, ['has', 'name']] : ['has', 'name'];
    }
    layer.paint = { ...(layer.paint ?? {}), 'text-color': colours };
  }
  setRange(style, 'poi_r7', 15, null);
  setRange(style, 'poi_transit', 16, null);
}

function applyBorders(style, palette) {
  patchPaint(style, 'boundary_2', {
    'line-color': palette.boundary,
    'line-opacity': interpolate(['zoom'], [[0, 0.55], [4, 1]]),
    'line-width': interpolate(['zoom'], [[3, 0.8], [6, 1.25], [12, 2]]),
  });
  const local = layerById(style, 'boundary_3');
  if (local) {
    local.filter = ['all',
      ['>=', ['get', 'admin_level'], 3],
      ['<=', ['get', 'admin_level'], 4],
      ['!=', ['coalesce', ['get', 'maritime'], 0], 1],
      ['!=', ['coalesce', ['get', 'disputed'], 0], 1],
      ['!', ['has', 'claimed_by']],
    ];
    local.minzoom = 4;
    local.paint = {
      ...(local.paint ?? {}),
      'line-color': palette.boundaryLocal,
      'line-dasharray': [3, 2],
      'line-width': interpolate(['zoom'], [[4, 0.8], [8, 1.2], [12, 1.6]]),
    };
  }
  patchPaint(style, 'boundary_disputed', { 'line-color': palette.boundary });
}

function removeClutter(style) {
  for (const id of group(
    'park_outline', 'road_path_pedestrian', 'bridge_path_pedestrian', 'bridge_path_pedestrian_casing',
    'tunnel_path_pedestrian', 'road_major_rail_hatching', 'bridge_major_rail_hatching',
    'tunnel_major_rail_hatching', 'road_transit_rail_hatching', 'bridge_transit_rail_hatching',
    'tunnel_transit_rail_hatching',
  )) hide(style, id);
  const pathNames = layerById(style, 'highway-name-path');
  if (pathNames) {
    pathNames.filter = ['all',
      ['==', ['get', 'class'], 'path'],
      ['match', ['get', 'subclass'], 'path', true, 'bridleway', true, 'cycleway', true, 'pedestrian', true, false],
      ['!=', ['coalesce', ['get', 'indoor'], 0], 1],
    ];
  }
}

/**
 * Add MapWire's Google Maps-inspired visual treatment to an OpenMapTiles style.
 *
 * The input is cloned. Public OpenMapTiles ids such as water, road_minor and poi_r1 identify the
 * layers being styled; MapWire's own added layers use the mapwire- prefix.
 */
export function mapwireStyle(base, options = {}) {
  const style = typeof base === 'string' ? JSON.parse(base) : structuredClone(base);
  style.layers ??= [];
  style.sources ??= {};
  const mode = options.mode ?? 'light';
  const palette = paletteFor(mode);

  installTwins(style);
  applyLand(style, palette);
  applyBuildings(style, palette);
  applyRoads(style, palette, options.roadWidthScale ?? 1);
  applyLabels(style, palette);
  applyPoi(style, mode !== 'light', options.poiIconSize ?? 0.8);
  applyBorders(style, palette);
  removeClutter(style);
  if (options.topography) applyTerrain(style, palette);
  if (options.glyphs) style.glyphs = options.glyphs;
  style.light = { ...(style.light ?? {}), intensity: 0.22 };
  return style;
}

export default mapwireStyle;
