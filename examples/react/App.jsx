import { useEffect, useRef } from "react";
import * as maplibre from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "mapwire/style.css";
import { createMap } from "mapwire";

export default function App() {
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

  return <div ref={container} className="mapwire-map" style={{ height: "100vh" }} />;
}
