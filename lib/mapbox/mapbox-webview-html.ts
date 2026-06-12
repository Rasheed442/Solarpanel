export function buildMapboxWebViewHtml(accessToken: string): string {
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
  <link href="https://api.mapbox.com/mapbox-gl-js/v3.9.0/mapbox-gl.css" rel="stylesheet" />
  <script src="https://api.mapbox.com/mapbox-gl-js/v3.9.0/mapbox-gl.js"></script>
  <style>
    html, body, #map { width: 100%; height: 100%; margin: 0; padding: 0; background: #070b12; }
    .station-marker {
      width: 38px;
      height: 38px;
      border-radius: 19px;
      border: 3px solid #050505;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 11px;
      font-weight: 700;
      font-family: system-ui, sans-serif;
      cursor: pointer;
      box-shadow: 0 3px 8px rgba(0,0,0,0.35);
    }
    .user-marker {
      width: 14px;
      height: 14px;
      border-radius: 7px;
      background: #00ff88;
      border: 2px solid #050505;
      box-shadow: 0 0 0 8px rgba(0,255,136,0.25);
    }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    mapboxgl.accessToken = ${JSON.stringify(accessToken)};
    let map = null;
    let stationMarkers = [];
    let userMarker = null;

    function clearStationMarkers() {
      stationMarkers.forEach(function(marker) { marker.remove(); });
      stationMarkers = [];
    }

    function addStationMarkers(stations) {
      if (!map) return;
      clearStationMarkers();
      stations.forEach(function(station) {
        var el = document.createElement("div");
        el.className = "station-marker";
        el.style.backgroundColor = station.available > 0 ? "#00ff88" : "#ff4d4d";
        el.style.color = station.available > 0 ? "#000000" : "#ffffff";
        el.textContent = "QR";
        el.addEventListener("click", function() {
          if (window.ReactNativeWebView) {
            window.ReactNativeWebView.postMessage(JSON.stringify({
              type: "stationPress",
              id: station.id
            }));
          }
        });
        var marker = new mapboxgl.Marker({ element: el, anchor: "center" })
          .setLngLat([station.lng, station.lat])
          .addTo(map);
        stationMarkers.push(marker);
      });
    }

    function updateUserMarker(center) {
      if (!map || !center) return;
      if (!userMarker) {
        var el = document.createElement("div");
        el.className = "user-marker";
        userMarker = new mapboxgl.Marker({ element: el, anchor: "center" })
          .setLngLat(center)
          .addTo(map);
      } else {
        userMarker.setLngLat(center);
      }
    }

    window.updateMap = function(config) {
      var center = config.center;
      var zoom = config.zoom;
      var stations = config.stations || [];

      if (!map) {
        map = new mapboxgl.Map({
          container: "map",
          style: "mapbox://styles/mapbox/dark-v11",
          center: center,
          zoom: zoom,
          attributionControl: false
        });
        map.on("load", function() {
          updateUserMarker(center);
          addStationMarkers(stations);
        });
        return;
      }

      updateUserMarker(center);
      addStationMarkers(stations);
      map.flyTo({ center: center, zoom: zoom, duration: 600, essential: true });
    };

    window.flyToMap = function(config) {
      if (!map) return;
      map.flyTo({
        center: config.center,
        zoom: config.zoom,
        duration: config.duration || 600,
        essential: true
      });
    };
  </script>
</body>
</html>`;
}
