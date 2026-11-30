/**
 * The demo uses the same public entry point as an integrating app:
 * createMap() supplies the renderer, OpenStreetMap style, theme and POI icons.
 */
import * as maplibre from 'https://unpkg.com/maplibre-gl@^6.3.0/dist/maplibre-gl.mjs';
import { createMap } from './index.js';

const START = {
  center: [-73.9857, 40.7484],
  zoom: 15.8,
  pitch: 45,
};

try {
  const map = await createMap({
    maplibre,
    container: 'map',
    ...START,
    theme: 'light',
  });
  map.addControl(new maplibre.NavigationControl({ visualizePitch: true }));

  const currentTheme = document.getElementById('current-theme');
  const hideHint = () => document.querySelector('.map-hint')?.classList.add('gone');
  map.once('dragstart', hideHint);

  document.getElementById('modes').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-mode]');
    if (!button) return;
    map.setTheme(button.dataset.mode);
    currentTheme.textContent = button.textContent;
    for (const item of document.querySelectorAll('#modes button')) {
      const selected = item === button;
      item.classList.toggle('on', selected);
      item.setAttribute('aria-pressed', String(selected));
    }
  });

  document.getElementById('topography').addEventListener('change', (event) => {
    map.setStyleOptions({ topography: event.target.checked });
  });
} catch (error) {
  const panel = document.getElementById('error');
  panel.hidden = false;
  panel.textContent = 'Could not create the map. Run npm run serve and check the network. ' + error.message;
}
