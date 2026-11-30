import type { Map } from 'maplibre-gl';

export interface MarkerOptions {
  backing?: string;
  width?: number;
  height?: number;
}

export interface RegisterPoiMarkersOptions {
  pixelRatio?: number;
  satellite?: boolean;
  fontUrl?: string;
  groups?: Array<[group: string, codepoint: number, color: string]>;
}

export const ICON_FONT_FAMILY: string;
export const ICON_FONT_URL: string;
export const MARKER_BACKING: string;
export const MARKER_BACKING_SATELLITE: string;
export const MARKER_CSS_WIDTH: number;
export const DEFAULT_DENSITY: number;

export function loadIconFont(url?: string): Promise<string>;
export function drawPoiMarker(
  context: CanvasRenderingContext2D,
  codepoint: number,
  color: string,
  options?: MarkerOptions,
): void;
export function poiMarkerImage(
  codepoint: number,
  color: string,
  options?: MarkerOptions & { pixelRatio?: number },
): ImageData;
export function registerPoiMarkers(
  map: Map,
  options?: RegisterPoiMarkersOptions,
): Promise<string[]>;
