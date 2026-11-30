import {
  createMap,
  mapwireStyle,
  type CreateMapOptions,
  type MapStyleOptions,
  type MapTheme,
  type MapWireMap,
} from './index.js';

const options: CreateMapOptions = {
  container: document.createElement('div'),
  center: [77.209, 28.6139],
  zoom: 12,
  theme: 'light',
};

const theme: MapTheme = 'dark';
const styleOptions: MapStyleOptions = {
  mode: theme,
  roadWidthScale: 1,
  topography: true,
};

const map: MapWireMap = await createMap(options);
map.setTheme('dark');
map.setStyleOptions(styleOptions);
map.getMapLibre();
map.destroy();

const style = mapwireStyle(
  { version: 8, sources: {}, layers: [] },
  styleOptions,
);
style.version;
