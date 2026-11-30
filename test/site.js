/**
 * A small MapWire site: the map, three themes, search and the locate control.
 *
 * This page integrates through MapWire's public createMap() API. It does not fetch the base style,
 * apply the theme or register POI icons itself.
 *
 * Search uses Nominatim, OpenStreetMap's geocoder, with one request per submitted search and no
 * request on every keystroke.
 */
import * as maplibre from 'https://unpkg.com/maplibre-gl@^6.3.0/dist/maplibre-gl.mjs';
import { createMap } from '../index.js';

const NOMINATIM = 'https://nominatim.openstreetmap.org/search';
const START = { center: [-73.9857, 40.7484], zoom: 15.8, pitch: 45 };

let map;
let pin;
try {
  map = await createMap({ maplibre, container: 'map', ...START, theme: 'light' });
  map.addControl(new maplibre.NavigationControl({ visualizePitch: true }), 'bottom-right');
  map.addControl(new maplibre.GeolocateControl({ trackUserLocation: true }), 'bottom-right');
  pin = new maplibre.Marker({ color: '#DB4437' });
} catch (error) {
  document.getElementById('notice').hidden = false;
  document.getElementById('notice-why').textContent = String(error?.message ?? error);
}

if (map) {
  document.querySelector('.test-actions').addEventListener('click', (event) => {
    const button = event.target.closest('button[data-mode]');
    if (!button) return;
    map.setTheme(button.dataset.mode);
    for (const item of document.querySelectorAll('button[data-mode]')) {
      const selected = item === button;
      item.classList.toggle('on', selected);
      item.setAttribute('aria-pressed', String(selected));
    }
  });

  document.getElementById('relief').addEventListener('change', (event) => {
    map.setStyleOptions({ topography: event.target.checked });
  });

  const input = document.getElementById('q');
  const results = document.getElementById('results');

  const goTo = (longitude, latitude, zoom) => {
    pin.setLngLat([longitude, latitude]).addTo(map);
    map.flyTo({ center: [longitude, latitude], zoom, pitch: START.pitch });
  };

  const choose = (place) => {
    results.hidden = true;
    input.value = place.name;
    goTo(place.lon, place.lat, place.zoom);
  };

  const showResults = (places) => {
    results.replaceChildren();
    for (const place of places) {
      const item = document.createElement('li');
      item.tabIndex = 0;
      const name = document.createElement('strong');
      name.textContent = place.name;
      const detail = document.createElement('small');
      detail.textContent = place.display_name;
      item.append(name, detail);
      item.addEventListener('click', () => choose(place));
      item.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          choose(place);
        }
      });
      results.append(item);
    }
    results.hidden = places.length === 0;
  };

  const search = async () => {
    const query = input.value.trim();
    if (query.length < 3) return;
    const url = new URL(NOMINATIM);
    url.searchParams.set('q', query);
    url.searchParams.set('format', 'jsonv2');
    url.searchParams.set('limit', '5');
    try {
      const response = await fetch(url, { headers: { 'Accept-Language': navigator.language || 'en' } });
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const found = await response.json();
      showResults(found.map((place) => ({
        ...place,
        name: place.name || place.display_name.split(',')[0],
        zoom: place.addresstype === 'country' ? 4 : place.addresstype === 'state' ? 7 : 16,
      })));
    } catch (error) {
      showResults([]);
      console.warn('Search failed:', error);
    }
  };

  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') search();
    if (event.key === 'Escape') results.hidden = true;
  });
}
