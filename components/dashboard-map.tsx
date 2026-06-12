import {
  ensureMapboxInitialized,
  isValidMapboxAccessToken,
  MAPBOX_ACCESS_TOKEN,
  MAPBOX_STYLE_URL
} from "@/lib/mapbox/config";
import {
  regionToZoomLevel,
  type MapRegion
} from "@/lib/mapbox/map-region";
import { MapboxWebViewMap } from "@/components/mapbox-webview-map";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef
} from "react";
import { Animated, Platform, StyleSheet, View } from "react-native";

export interface DashboardMapStation {
  id: string;
  lat: number;
  lng: number;
  name: string;
  available: number;
}

export interface DashboardMapHandle {
  flyToRegion: (region: MapRegion) => void;
}

interface DashboardMapProps {
  stations: DashboardMapStation[];
  mapRegion: MapRegion;
  onStationPress: (station: DashboardMapStation) => void;
}

type MapboxModule = typeof import("@rnmapbox/maps");

let MapboxNative: MapboxModule | null = null;
if (Platform.OS !== "web") {
  try {
    MapboxNative = require("@rnmapbox/maps") as MapboxModule;
  } catch (error) {
    console.warn("Failed to load @rnmapbox/maps", error);
  }
}

const hasValidToken = isValidMapboxAccessToken(MAPBOX_ACCESS_TOKEN);
const canUseNativeMapbox =
  Platform.OS !== "web" && Boolean(MapboxNative) && hasValidToken;
const canUseWebViewMapbox =
  Platform.OS !== "web" && !canUseNativeMapbox && hasValidToken;

if (canUseNativeMapbox) {
  ensureMapboxInitialized();
}

function NativeMapboxMap({
  stations,
  mapRegion,
  onStationPress,
  mapRef
}: DashboardMapProps & {
  mapRef: React.Ref<DashboardMapHandle>;
}) {
  const cameraRef = useRef<import("@rnmapbox/maps").Camera>(null);
  const pulseScale = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(0.6)).current;

  const flyToRegion = (region: MapRegion) => {
    cameraRef.current?.setCamera({
      centerCoordinate: [region.longitude, region.latitude],
      zoomLevel: regionToZoomLevel(region.latitudeDelta),
      animationDuration: 600,
      animationMode: "flyTo"
    });
  };

  useImperativeHandle(mapRef, () => ({ flyToRegion }), []);

  useEffect(() => {
    flyToRegion(mapRegion);
  }, [mapRegion.latitude, mapRegion.longitude, mapRegion.latitudeDelta]);

  useEffect(() => {
    Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(pulseScale, {
            toValue: 2.2,
            duration: 2000,
            useNativeDriver: true
          }),
          Animated.timing(pulseScale, {
            toValue: 1,
            duration: 0,
            useNativeDriver: true
          })
        ]),
        Animated.sequence([
          Animated.timing(pulseOpacity, {
            toValue: 0,
            duration: 2000,
            useNativeDriver: true
          }),
          Animated.timing(pulseOpacity, {
            toValue: 0.6,
            duration: 0,
            useNativeDriver: true
          })
        ])
      ])
    ).start();
  }, [pulseOpacity, pulseScale]);

  if (!MapboxNative) return null;

  const { Camera, MapView, PointAnnotation } = MapboxNative;

  return (
    <MapView style={styles.map} styleURL={MAPBOX_STYLE_URL} scaleBarEnabled={false}>
      <Camera
        ref={cameraRef}
        defaultSettings={{
          centerCoordinate: [mapRegion.longitude, mapRegion.latitude],
          zoomLevel: regionToZoomLevel(mapRegion.latitudeDelta)
        }}
      />
      <PointAnnotation
        id="map-center"
        coordinate={[mapRegion.longitude, mapRegion.latitude]}
      >
        <View style={styles.userLocationMarkerContainer}>
          <Animated.View
            style={[
              styles.userPulse,
              { transform: [{ scale: pulseScale }], opacity: pulseOpacity }
            ]}
          />
          <View style={styles.userDot} />
        </View>
      </PointAnnotation>
      {stations.map((station) => (
        <PointAnnotation
          key={station.id}
          id={station.id}
          coordinate={[station.lng, station.lat]}
          onSelected={() => onStationPress(station)}
        >
          <View
            style={[
              styles.stationMarkerPin,
              {
                backgroundColor: station.available > 0 ? "#00ff88" : "#ff4d4d"
              }
            ]}
          >
            <MaterialCommunityIcons
              name="qrcode"
              size={16}
              color={station.available > 0 ? "#000000" : "#ffffff"}
            />
          </View>
        </PointAnnotation>
      ))}
    </MapView>
  );
}

export const DashboardMap = forwardRef<DashboardMapHandle, DashboardMapProps>(
  function DashboardMap(props, ref) {
    if (canUseNativeMapbox) {
      return <NativeMapboxMap {...props} mapRef={ref} />;
    }

    if (canUseWebViewMapbox) {
      return <MapboxWebViewMap ref={ref} {...props} />;
    }

    return <View style={styles.mapUnavailable} />;
  }
);

const styles = StyleSheet.create({
  map: {
    ...StyleSheet.absoluteFillObject
  },
  mapUnavailable: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "#070b12"
  },
  userLocationMarkerContainer: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center"
  },
  userPulse: {
    position: "absolute",
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(0, 255, 136, 0.3)"
  },
  userDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#00ff88",
    borderWidth: 2,
    borderColor: "#050505"
  },
  stationMarkerPin: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#050505"
  }
});
