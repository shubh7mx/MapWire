import type { StyleSpecification } from 'maplibre-gl';

export type MapTheme = 'light' | 'dark' | 'amoled';

export interface MapStyleOptions {
  mode?: MapTheme;
  roadWidthScale?: number;
  roadEdges?: boolean;
  topography?: boolean;
  poiIconSize?: number;
  glyphs?: string;
}

export const POI_GROUPS: Array<[group: string, codepoint: number, color: string]>;
export const POI_CLASS_GROUPS: Record<string, string[]>;
export const TERRAIN_TILES: string;

export function mapwireStyle(
  base: StyleSpecification | string,
  options?: MapStyleOptions,
): StyleSpecification;

export function poiLabelColor(group: string, dark: boolean): string;
export function poiMarkerId(group: string): string;

export default mapwireStyle;
