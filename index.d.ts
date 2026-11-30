import type { Map, MapOptions, StyleSpecification } from 'maplibre-gl';
import type { MapStyleOptions, MapTheme } from './mapwire.js';

export interface CreateMapOptions extends Omit<MapOptions, 'container' | 'style'> {
  container: string | HTMLElement;
  theme?: MapTheme;
  style?: string | StyleSpecification;
  styleOptions?: MapStyleOptions;
  markers?: boolean | Record<string, unknown>;
  maplibre?: { Map: new (options: MapOptions) => Map };
}

export interface MapWireMap extends Map {
  setTheme(theme: MapTheme): this;
  setStyleOptions(options: MapStyleOptions): this;
  getMapLibre(): this;
  destroy(): void;
}

export function createMap(options: CreateMapOptions): Promise<MapWireMap>;
export default createMap;
export const DEFAULT_STYLE_URL: string;
export { mapwireStyle } from './mapwire.js';
export * from './mapwire.js';
export * from './poi-markers.js';
