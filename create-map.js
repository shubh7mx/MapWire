import { mapwireStyle } from './mapwire.js';
import { registerPoiMarkers } from './poi-markers.js';

/** OpenFreeMap Liberty: keyless OpenStreetMap vector tiles and the base style MapWire is tuned on. */
export const DEFAULT_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

async function loadStyle(style) {
  if (typeof style !== 'string') return style;
  const response = await fetch(style);
  if (!response.ok) throw new Error('MapWire could not load its base style: HTTP ' + response.status);
  return response.json();
}

/**
 * Create a MapLibre map with the MapWire theme and POI markers already wired up.
 *
 * This is the normal integration entry point. It is intentionally browser-only: call it after the
 * container exists, never during server rendering.
 *
 * @param {object} options MapLibre map options plus MapWire's theme and style options.
 * @param {string|HTMLElement} options.container The map container or its element id.
 * @param {'light'|'dark'|'amoled'} [options.theme='light'] The initial MapWire theme.
 * @param {string|object} [options.style=DEFAULT_STYLE_URL] An OpenMapTiles style URL or object.
 * @param {object} [options.styleOptions] Low-level mapwireStyle options such as topography.
 * @param {boolean|object} [options.markers=true] Register POI markers, or pass marker options.
 * @param {object} [options.maplibre] An already imported MapLibre module, useful for CDN apps.
 * @returns {Promise<import('maplibre-gl').Map>} A MapLibre map with setTheme, setStyleOptions,
 *          getMapLibre and destroy added.
 */
export async function createMap(options = {}) {
  if (typeof document === 'undefined') {
    throw new Error('MapWire createMap() runs in the browser only.');
  }
  const {
    container,
    theme = 'light',
    style = DEFAULT_STYLE_URL,
    styleOptions = {},
    markers = true,
    maplibre,
    ...mapOptions
  } = options;
  if (!container) throw new Error('MapWire createMap() requires a container.');
  if (typeof container === 'string' && !document.getElementById(container)) {
    throw new Error('MapWire map container not found: #' + container);
  }

  const MapLibre = maplibre ?? await import('maplibre-gl');
  if (typeof MapLibre.Map !== 'function') {
    throw new Error('MapWire needs MapLibre GL JS. Install maplibre-gl or pass its module as maplibre.');
  }

  const baseStyle = await loadStyle(style);
  let currentTheme = theme;
  let currentStyleOptions = { ...styleOptions };
  const map = new MapLibre.Map({
    ...mapOptions,
    container,
    style: mapwireStyle(baseStyle, { ...currentStyleOptions, mode: currentTheme }),
  });

  if (markers !== false) {
    const markerOptions = typeof markers === 'object' ? markers : {};
    map.on('style.load', () => {
      registerPoiMarkers(map, markerOptions).catch((error) => console.warn('MapWire POI markers:', error));
    });
  }

  const applyStyle = () => map.setStyle(mapwireStyle(baseStyle, { ...currentStyleOptions, mode: currentTheme }));

  /** Switch theme without rebuilding the map or losing MapLibre event listeners. */
  map.setTheme = (nextTheme) => {
    currentTheme = nextTheme;
    return applyStyle();
  };

  /** Change style options such as topography, then reapply the active theme. */
  map.setStyleOptions = (nextOptions) => {
    currentStyleOptions = { ...currentStyleOptions, ...nextOptions };
    return applyStyle();
  };

  /** Escape hatch for features that need the native MapLibre instance. */
  map.getMapLibre = () => map;

  /** Framework cleanup entry point. */
  map.destroy = () => map.remove();

  return map;
}
