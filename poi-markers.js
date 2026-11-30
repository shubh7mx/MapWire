import { POI_GROUPS, poiMarkerId } from './theme/poi-categories.js';

export const ICON_FONT_FAMILY = 'Material Icons';
export const ICON_FONT_URL = new URL('./fonts/MaterialIcons-Regular.ttf', import.meta.url).href;
export const MARKER_BACKING = '#9aa0a6';
export const MARKER_BACKING_SATELLITE = '#ffffff';
export const MARKER_CSS_WIDTH = 38;
export const DEFAULT_DENSITY = 2;

const iconFonts = new Map();

export function loadIconFont(url = ICON_FONT_URL) {
  if (!iconFonts.has(url)) {
    const loading = (async () => {
    const face = new FontFace(ICON_FONT_FAMILY, 'url(' + url + ')');
    await face.load();
    document.fonts.add(face);
    return ICON_FONT_FAMILY;
    })().catch((error) => {
      iconFonts.delete(url);
      throw error;
    });
    iconFonts.set(url, loading);
  }
  return iconFonts.get(url);
}

function deviceDensity() {
  if (typeof window === 'undefined') return DEFAULT_DENSITY;
  return Math.min(3, Math.max(1, window.devicePixelRatio || DEFAULT_DENSITY));
}

/**
 * Draw the MapWire POI pin: a muted backing pin, a category circle and a white Material glyph.
 * The category circle is centred in the bitmap, so the renderer's centre anchor marks the place.
 */
export function drawPoiMarker(context, codepoint, colour, options = {}) {
  const width = options.width ?? MARKER_CSS_WIDTH;
  const height = options.height ?? width * 0.9;
  const backing = options.backing ?? MARKER_BACKING;
  const cx = width / 2;
  const cy = height / 2;
  const outer = width * 0.3;
  const inner = width * 0.24;
  const tip = height - width * 0.025;

  context.save();
  context.translate(0, width * 0.03);
  context.fillStyle = 'rgba(0, 0, 0, 0.24)';
  context.beginPath();
  context.ellipse(cx, tip, width * 0.14, width * 0.045, 0, 0, Math.PI * 2);
  context.fill();
  context.restore();

  context.fillStyle = backing;
  context.beginPath();
  context.arc(cx, cy, outer, 0, Math.PI * 2);
  context.fill();
  context.beginPath();
  context.moveTo(cx - outer * 0.42, cy + outer * 0.55);
  context.lineTo(cx, tip);
  context.lineTo(cx + outer * 0.42, cy + outer * 0.55);
  context.closePath();
  context.fill();

  context.fillStyle = colour;
  context.beginPath();
  context.arc(cx, cy, inner, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = '#ffffff';
  context.font = inner * 1.15 + 'px ' + ICON_FONT_FAMILY;
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.fillText(String.fromCodePoint(codepoint), cx, cy);
}

export function poiMarkerImage(codepoint, colour, options = {}) {
  const density = options.pixelRatio ?? deviceDensity();
  const cssWidth = options.width ?? MARKER_CSS_WIDTH;
  const cssHeight = options.height ?? cssWidth * 0.9;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(cssWidth * density);
  canvas.height = Math.round(cssHeight * density);
  const context = canvas.getContext('2d');
  drawPoiMarker(context, codepoint, colour, {
    ...options,
    width: canvas.width,
    height: canvas.height,
  });
  return context.getImageData(0, 0, canvas.width, canvas.height);
}

/**
 * Register MapWire's POI images on a loaded MapLibre style.
 * Call again after a style reload; createMap() does this automatically.
 */
export async function registerPoiMarkers(map, options = {}) {
  await loadIconFont(options.fontUrl ?? ICON_FONT_URL);
  const density = options.pixelRatio ?? deviceDensity();
  const backing = options.satellite ? MARKER_BACKING_SATELLITE : MARKER_BACKING;
  const added = [];
  for (const [category, codepoint, colour] of options.groups ?? POI_GROUPS) {
    const id = poiMarkerId(category);
    if (map.hasImage?.(id)) continue;
    map.addImage(id, poiMarkerImage(codepoint, colour, { backing, pixelRatio: density }), { pixelRatio: density });
    added.push(id);
  }
  return added;
}
