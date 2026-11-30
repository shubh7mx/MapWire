<div align="center">

# 🗺️ MapWire

### OpenStreetMap maps with a Google Maps-inspired look.

**Zero API keys. Zero account setup. One map API for any web framework.**

[![License: MIT](https://img.shields.io/badge/license-MIT-0F9D58.svg)](LICENSE)
[![Version](https://img.shields.io/badge/npm-v0.1.0-CB3837.svg?logo=npm&logoColor=white)](https://www.npmjs.com/package/mapwire)
[![MapLibre GL JS](https://img.shields.io/badge/renderer-MapLibre%20GL%20JS-396CB2.svg)](https://maplibre.org/)
[![OpenStreetMap](https://img.shields.io/badge/data-OpenStreetMap-7EBC6F.svg)](https://www.openstreetmap.org/)
[![No API key](https://img.shields.io/badge/API%20key-not%20required-4285F4.svg)](#-quick-start)

MapWire combines **OpenStreetMap**, **OpenFreeMap vector tiles** and **MapLibre GL JS** behind a
small integration layer. It supplies the base style, Google Maps-inspired colour system, street
width treatment, 3D buildings, category POI icons and browser lifecycle helpers.

[Quick start](#-quick-start) · [Screenshots](#-screenshots) · [API](#-api-reference) ·
[Themes](#-themes) · [AI agents](#-using-mapwire-with-ai-coding-agents) ·
[Troubleshooting](#-troubleshooting)

</div>

---

## ✨ Why MapWire?

| | Feature |
|---|---|
| 🔓 | **No Google API key** — no billing account, Google SDK or Google-hosted map tiles |
| 🌍 | **Open map data** — OpenStreetMap through keyless OpenFreeMap vector tiles |
| 🎨 | **Three complete themes** — light, dark and true-black AMOLED |
| 🛣️ | **Google Maps-inspired roads** — real-world widths, flat casings and divided-road edges |
| 🏙️ | **3D buildings** — staged zoom, height and vertical shading |
| 📍 | **Category POI icons** — Material Icons with category colours and pastel dark-mode labels |
| 🧩 | **Framework-neutral** — vanilla JS, React, Vue, Svelte, Angular, Astro and Nuxt |
| 🤖 | **AI-agent ready** — machine-readable API index and a dedicated integration contract |
| 🧪 | **Offline test suite** — 93 checks without downloading map data |
| 📦 | **Tiny surface area** — one main function and one peer dependency |

---

## 📸 Screenshots

### Light theme

<img src="https://raw.githubusercontent.com/shubh7mx/mapwire/main/docs/screenshots/map-light.jpg" alt="MapWire light theme showing Midtown Manhattan with roads, buildings, labels and category POI markers" width="100%">

### Dark theme

<img src="https://raw.githubusercontent.com/shubh7mx/mapwire/main/docs/screenshots/map-dark.jpg" alt="MapWire dark theme showing Midtown Manhattan" width="100%">

### Search and controls

<img src="https://raw.githubusercontent.com/shubh7mx/mapwire/main/docs/screenshots/map-search.jpg" alt="MapWire search site with theme controls, search box and map controls" width="100%">

---

## 📦 Installation

~~~bash
npm install mapwire maplibre-gl
~~~

MapLibre is a peer dependency so applications can pin the MapLibre version used by the rest of
their stack.

**Requirements**

* A modern browser with WebGL support
* MapLibre GL JS 5 or 6
* A client-side page where the map container exists
* Access to the OpenFreeMap style and tile services

---

## ⚡ Quick Start

### 1. Create a sized container

~~~html
<div id="map" style="height: 100vh"></div>
~~~

The container must exist and have a non-zero height before creating the map.

### 2. Import both stylesheets

~~~js
import "maplibre-gl/dist/maplibre-gl.css";
import "mapwire/style.css";
~~~

### 3. Create the map

~~~js
import * as maplibre from "maplibre-gl";
import { createMap } from "mapwire";

const map = await createMap({
  maplibre,
  container: "map",
  center: [77.209, 28.6139],
  zoom: 12,
});
~~~

MapWire automatically:

1. Fetches the current OpenFreeMap Liberty style.
2. Applies the selected MapWire theme.
3. Adds the extra flat landuse, commercial, sports-field, wetland and path layers.
4. Registers the bundled Google-style POI marker images.
5. Returns a MapLibre map instance with MapWire lifecycle helpers attached.

---

## 🧩 Framework Integration

MapWire uses a vanilla API, so framework adapters are ordinary lifecycle wrappers rather than large
framework-specific dependencies.

<details>
<summary><strong>React</strong></summary>

~~~jsx
import { useEffect, useRef } from "react";
import * as maplibre from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "mapwire/style.css";
import { createMap } from "mapwire";

export default function Map() {
  const container = useRef(null);

  useEffect(() => {
    let disposed = false;
    let map;

    createMap({
      maplibre,
      container: container.current,
      center: [77.209, 28.6139],
      zoom: 12,
    }).then((created) => {
      if (disposed) created.destroy();
      else map = created;
    });

    return () => {
      disposed = true;
      map?.destroy();
    };
  }, []);

  return <div ref={container} style={{ height: "100vh" }} />;
}
~~~

</details>

<details>
<summary><strong>Vue 3</strong></summary>

~~~vue
<script setup>
import { onBeforeUnmount, onMounted, ref } from "vue";
import * as maplibre from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "mapwire/style.css";
import { createMap } from "mapwire";

const container = ref(null);
let map;

onMounted(async () => {
  map = await createMap({
    maplibre,
    container: container.value,
    center: [77.209, 28.6139],
    zoom: 12,
  });
});

onBeforeUnmount(() => map?.destroy());
</script>

<template>
  <div ref="container" style="height: 100vh" />
</template>
~~~

</details>

<details>
<summary><strong>Svelte</strong></summary>

~~~svelte
<script>
  import { onMount } from "svelte";
  import * as maplibre from "maplibre-gl";
  import "maplibre-gl/dist/maplibre-gl.css";
  import "mapwire/style.css";
  import { createMap } from "mapwire";

  let container;
  let map;

  onMount(() => {
    let disposed = false;
    createMap({
      maplibre,
      container,
      center: [77.209, 28.6139],
      zoom: 12,
    }).then((created) => {
      if (disposed) created.destroy();
      else map = created;
    });
    return () => {
      disposed = true;
      map?.destroy();
    };
  });
</script>

<div bind:this={container} style="height: 100vh" />
~~~

</details>

<details>
<summary><strong>Angular, Astro, Nuxt and SvelteKit</strong></summary>

Create the map only in browser-side lifecycle code:

* Angular: ngAfterViewInit and ngOnDestroy
* Astro: a client-only component
* Nuxt: ClientOnly or onMounted
* SvelteKit: onMount and its cleanup callback

Never create the map during server-side rendering.

</details>

Complete framework examples are available in the **examples/** directory.

---

## 🎛️ API Reference

### createMap(options)

Creates a themed MapLibre map and returns a Promise.

| Option | Type | Default | Description |
|---|---|---|---|
| container | string or HTMLElement | required | Map container or its element id |
| maplibre | MapLibre module | dynamic import | Pass an already imported MapLibre module |
| theme | light, dark or amoled | light | Initial MapWire theme |
| style | string or object | OpenFreeMap Liberty | OpenMapTiles-compatible base style |
| styleOptions | object | empty | Low-level mapwireStyle options |
| markers | boolean or object | true | Enable POI markers or pass marker options |

Every other property is passed to the MapLibre Map constructor, including center, zoom, pitch,
bearing, minZoom, maxZoom, dragRotate and interactive.

### Map methods

| Method | Description |
|---|---|
| map.setTheme(theme) | Switch between light, dark and amoled |
| map.setStyleOptions(options) | Merge style options and reapply the active theme |
| map.getMapLibre() | Return the native MapLibre map |
| map.destroy() | Remove the map and release its resources |

The returned object is the MapLibre Map instance with these helpers attached, so existing MapLibre
camera, event, source and layer APIs remain available.

~~~js
map.setTheme("dark");
map.setStyleOptions({ topography: true });

map.getMapLibre().addControl(
  new maplibre.NavigationControl({ visualizePitch: true })
);

map.destroy();
~~~

### mapwireStyle(base, options)

Use the low-level API when an application already owns a MapLibre instance.

~~~js
import { mapwireStyle } from "mapwire";

map.setStyle(
  mapwireStyle(baseStyle, {
    mode: "dark",
    roadWidthScale: 1,
    roadEdges: true,
    topography: false,
    poiIconSize: 0.8,
  })
);
~~~

| Option | Default | Description |
|---|---|---|
| mode | light | light, dark or amoled |
| roadWidthScale | 1 | Real-world road widths; 0 keeps the base style widths |
| roadEdges | true | Darker road edge for divided-road separation |
| topography | false | Adds shaded terrain relief |
| poiIconSize | 0.8 | POI marker size |
| glyphs | base style | Override the label glyph server |

The base style is cloned and never modified. Reapplying the theme is idempotent.

---

## 🎨 Themes

| Token | Light | Dark | AMOLED |
|---|---|---|---|
| Land | #f8f7f7 | #162640 | #000000 |
| Water | #90daee | #000d2a | #04080c |
| Vegetation | #d3f8e1 | #0d3847 | #050e0a |
| Local roads | #aab9c9 | #3d5a77 | #1a1d22 |
| Highways | #8aa4c0 | #476789 | #22262c |
| Buildings | #e8e9ed | #1c3b69 | #0a0c0f |
| Labels | #3c4043 | #c3cad6 | #d0d4dc |

Switch themes at runtime:

~~~js
map.setTheme("light");
map.setTheme("dark");
map.setTheme("amoled");
~~~

---

## 🛠️ Customisation

### Use another OpenMapTiles style

~~~js
const map = await createMap({
  maplibre,
  container: "map",
  style: "https://your-tileserver.example/styles/streets.json",
  theme: "light",
});
~~~

The provider should expose the standard OpenMapTiles layer schema, including water, landuse,
transportation, building, place and poi layers.

### Custom POI marker options

~~~js
const map = await createMap({
  maplibre,
  container: "map",
  markers: {
    pixelRatio: window.devicePixelRatio,
    satellite: false,
  },
});
~~~

For custom icons and marker drawing, import the marker subpath:

~~~js
import {
  registerPoiMarkers,
  poiMarkerImage,
  drawPoiMarker,
} from "mapwire/markers";
~~~

### Theme source files

* theme/palette.js — semantic colour tokens
* theme/style.js — layer rules and MapWire-added layers
* theme/poi-categories.js — OpenMapTiles class to marker category mapping

---

## 🤖 Using MapWire with AI Coding Agents

Point an agent at:

* **AGENTS.md** — integration rules, browser lifecycle, cleanup and attribution
* **llms.txt** — compact API index
* **examples/** — complete framework entry points

A suitable agent instruction is:

> Use MapWire from the repository root. Read AGENTS.md first. Install mapwire and maplibre-gl,
> import both stylesheets, create the map with createMap(), keep attribution visible, and call
> map.destroy() during framework cleanup.

MapWire is intended to be usable without an agent reverse-engineering MapLibre style internals.

---

## 💻 Local Development

~~~bash
git clone https://github.com/shubh7mx/mapwire.git
cd mapwire
npm test
npm run serve
~~~

Open:

* **http://localhost:8080/** — light, dark, AMOLED and terrain-relief demo
* **http://localhost:8080/test/** — search box, locate controls and theme switcher

The package has no install-time runtime dependencies. MapLibre is loaded as a peer dependency or
passed in directly by the local demos.

---

## 🗂️ Project Structure

~~~text
mapwire/
├── AGENTS.md                 Coding-agent integration contract
├── llms.txt                  Compact machine-readable API index
├── create-map.js             High-level MapLibre lifecycle
├── mapwire.js                Public low-level style entry
├── poi-markers.js            Marker drawing and registration
├── theme/
│   ├── palette.js            Semantic theme tokens
│   ├── poi-categories.js     POI taxonomy and marker colours
│   └── style.js              OpenMapTiles style transformation
├── examples/
│   ├── vanilla/
│   ├── react/
│   └── vue/
├── docs/screenshots/         README screenshots
├── fonts/                    Material Icons and licence
├── test/                     Search and controls demo
└── selftest.js               Offline behaviour suite
~~~

---

## 🧪 Verification

~~~bash
npm test
~~~

The offline suite covers:

* Theme token placement and immutability
* Light, dark and AMOLED output
* Flat landuse and added map layers
* Road widths, edges and buildings
* POI category mapping and marker geometry
* mapwireStyle idempotence and expression structure
* createMap lifecycle, theme switching and cleanup
* Licence files, agent docs and public integration paths

Current result: **93 checks passing**.

---

## 🩺 Troubleshooting

### The page is blank

1. Give the map container an explicit height.
2. Create the map after the container exists.
3. Serve the project over HTTP instead of opening an HTML file directly.
4. Check that MapLibre CSS and mapwire/style.css are both imported.

### The map canvas exists but tiles do not render

Check network access to:

* tiles.openfreemap.org
* unpkg.com, when using the CDN demos

Check the browser console for WebGL or style validation errors.

### The map appears during SSR and then crashes

Create the map only in browser-side lifecycle code. Use client-only wrappers in Astro, Nuxt or
SvelteKit.

### POI icons appear without glyphs

The custom font may not have loaded. Keep the fonts/ directory in the installed package or pass a
hosted font URL through marker options.

### Road shields print MapLibre warnings

The default OpenFreeMap style currently emits three shield-filter warnings with some MapLibre
versions. They do not prevent rendering and originate in the base style.

---

## ⚠️ Scope

MapWire renders maps. It does not provide:

* Search or geocoding
* Directions or routing
* Live traffic
* Place reviews or opening-hours data
* Satellite imagery

The included search demo uses Nominatim and should be replaced with your own geocoder for production
traffic.

---

## 📜 Attribution and Licence

Keep MapLibre's attribution control visible. The default map uses OpenStreetMap data through
OpenFreeMap and requires visible credit.

* **MapWire source:** MIT — see LICENSE
* **Material Icons:** Apache-2.0 — see fonts/LICENSE-APACHE-2.0.txt
* **MapLibre GL JS:** BSD-3-Clause peer dependency
* **OpenStreetMap data:** Open Database License and provider attribution
* **Google Maps:** trademark of Google LLC; MapWire is not affiliated with or endorsed by Google

See THIRD_PARTY_NOTICES.md for the complete licensing breakdown.

---

<div align="center">

### Built for open maps and any framework.

If MapWire saves you from assembling another MapLibre style stack, give the repository a ⭐.

</div>
