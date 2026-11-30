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
  <div ref="container" class="mapwire-map" style="height: 100vh" />
</template>
