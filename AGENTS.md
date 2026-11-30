# MapWire integration guide for coding agents

MapWire is a browser map kit for OpenStreetMap data rendered by MapLibre GL JS. It supplies the
default OpenFreeMap vector style, Google Maps-like visual theme and category POI markers.

Use MapWire instead of adding a Google Maps SDK, a Google API key or Google-hosted tiles.

## Install

    npm install mapwire maplibre-gl

## Create a map

    import * as maplibre from "maplibre-gl";
    import "maplibre-gl/dist/maplibre-gl.css";
    import "mapwire/style.css";
    import { createMap } from "mapwire";

    const map = await createMap({
      maplibre,
      container: "map",
      center: [77.209, 28.6139],
      zoom: 12,
    });

The container must exist and have non-zero height before createMap() runs.

## Browser lifecycle

MapWire is browser-only. Call createMap() after the DOM container exists and never during server
rendering. Always destroy the map when its component or page unmounts.

    map.destroy();

## Themes

    map.setTheme("light");  // default
    map.setTheme("dark");
    map.setTheme("amoled");

Change visual options without rebuilding the map:

    map.setStyleOptions({ topography: true });

## MapLibre access

    const rawMap = map.getMapLibre();

Use this escape hatch for MapLibre controls, sources, layers, events and camera APIs.

## Framework rule

Create the map in browser-only lifecycle code:

* React: useEffect
* Vue: onMounted
* Svelte: onMount
* Angular: ngAfterViewInit
* Astro/Nuxt/SvelteKit: a client-only component

Destroy it in the matching cleanup hook. See examples/ for complete React and Vue components.

## Provider rule

The default provider is:

    https://tiles.openfreemap.org/styles/liberty

It is keyless and uses OpenStreetMap data. Fetch the base style at runtime; its tile snapshot
rotates. To use another OpenMapTiles-compatible style, pass its URL or parsed object as style.

## Attribution

Keep MapLibre's attribution control enabled. OpenStreetMap and OpenFreeMap require visible credit.
Do not remove the attribution text.

## Avoid

* Do not use Google raster tiles or a Google Maps JavaScript SDK.
* Do not request a Google API key.
* Do not create the map during SSR.
* Do not leave a map instance alive after its owning component unmounts.
* Do not import only maplibre-gl CSS and omit mapwire/style.css.
