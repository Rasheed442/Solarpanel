export interface MapRegion {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
}

export const DEFAULT_MAP_REGION: MapRegion = {
  latitude: 6.6139,
  longitude: 3.3582,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08
};

export interface CabinetCoordinates {
  latitude: number;
  longitude: number;
}

export function computeMapRegion(cabinets: CabinetCoordinates[]): MapRegion {
  if (cabinets.length === 0) return DEFAULT_MAP_REGION;

  const lats = cabinets.map((cabinet) => cabinet.latitude);
  const lngs = cabinets.map((cabinet) => cabinet.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLng + maxLng) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * 1.5, 0.02),
    longitudeDelta: Math.max((maxLng - minLng) * 1.5, 0.02)
  };
}

export function regionToZoomLevel(latitudeDelta: number): number {
  const zoom = Math.log2(360 / latitudeDelta) - 1;
  return Math.min(Math.max(zoom, 9), 17);
}
