import {
  isValidMapboxAccessToken,
  MAPBOX_ACCESS_TOKEN
} from "@/lib/mapbox/config";
import { buildMapboxWebViewHtml } from "@/lib/mapbox/mapbox-webview-html";
import {
  regionToZoomLevel,
  type MapRegion
} from "@/lib/mapbox/map-region";
import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef
} from "react";
import { StyleSheet, View } from "react-native";
import { WebView, type WebViewMessageEvent } from "react-native-webview";
export interface MapboxMapStation {
  id: string;
  lat: number;
  lng: number;
  name: string;
  available: number;
}

export interface MapboxMapHandle {
  flyToRegion: (region: MapRegion) => void;
}

interface MapboxWebViewMapProps {
  stations: MapboxMapStation[];
  mapRegion: MapRegion;
  onStationPress: (station: MapboxMapStation) => void;
}

function toMapConfig(region: MapRegion, stations: MapboxMapStation[]) {
  return {
    center: [region.longitude, region.latitude],
    zoom: regionToZoomLevel(region.latitudeDelta),
    stations: stations.map((station) => ({
      id: station.id,
      lng: station.lng,
      lat: station.lat,
      available: station.available
    }))
  };
}

export const MapboxWebViewMap = forwardRef<MapboxMapHandle, MapboxWebViewMapProps>(
  function MapboxWebViewMap({ stations, mapRegion, onStationPress }, ref) {
    const webViewRef = useRef<WebView>(null);
    const isReadyRef = useRef(false);
    const latestConfigRef = useRef(toMapConfig(mapRegion, stations));

    const html = useMemo(() => {
      if (!isValidMapboxAccessToken(MAPBOX_ACCESS_TOKEN)) return "";
      return buildMapboxWebViewHtml(MAPBOX_ACCESS_TOKEN);
    }, []);

    const postToMap = (script: string) => {
      webViewRef.current?.injectJavaScript(`${script}; true;`);
    };

    const syncMap = (region: MapRegion, nextStations: MapboxMapStation[]) => {
      const config = toMapConfig(region, nextStations);
      latestConfigRef.current = config;
      if (!isReadyRef.current) return;
      postToMap(`window.updateMap(${JSON.stringify(config)})`);
    };

    const flyToRegion = (region: MapRegion) => {
      const payload = {
        center: [region.longitude, region.latitude],
        zoom: regionToZoomLevel(region.latitudeDelta),
        duration: 600
      };
      if (!isReadyRef.current) return;
      postToMap(`window.flyToMap(${JSON.stringify(payload)})`);
    };

    useImperativeHandle(ref, () => ({ flyToRegion }), []);

    useEffect(() => {
      syncMap(mapRegion, stations);
    }, [mapRegion, stations]);

    const handleLoadEnd = () => {
      isReadyRef.current = true;
      postToMap(`window.updateMap(${JSON.stringify(latestConfigRef.current)})`);
    };

    const handleMessage = (event: WebViewMessageEvent) => {
      try {
        const data = JSON.parse(event.nativeEvent.data) as {
          type?: string;
          id?: string;
        };
        if (data.type === "stationPress" && data.id) {
          const station = stations.find((item) => item.id === data.id);
          if (station) onStationPress(station);
        }
      } catch {
        // Ignore malformed WebView messages.
      }
    };

    if (!html) {
      return <View style={styles.map} />;
    }

    return (
      <WebView
        ref={webViewRef}
        originWhitelist={["*"]}
        source={{ html }}
        style={styles.map}
        onLoadEnd={handleLoadEnd}
        onMessage={handleMessage}
        javaScriptEnabled
        domStorageEnabled
        scrollEnabled={false}
        bounces={false}
        overScrollMode="never"
        setSupportMultipleWindows={false}
      />
    );
  }
);

const styles = StyleSheet.create({
  map: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#070b12"
  }
});
