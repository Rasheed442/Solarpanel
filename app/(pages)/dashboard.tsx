import { RentalFormModal } from "@/components/rental-form-modal";
import { useAuth } from "@/contexts/auth-context";
import {
  fetchAvailableCabinets,
  initRent,
  parseDeviceIdFromQr,
  RentalApiError,
  type AvailableCabinet,
  type RentalFormData
} from "@/lib/rental/unlock-powerbank";
import { openPaymentCheckout } from "@/lib/rental/open-payment-checkout";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Dimensions,
  Modal,
  PanResponder,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

let MapView: any = null;
let Marker: any = null;
if (Platform.OS !== "web") {
  try {
    const Maps = require("react-native-maps");
    MapView = Maps.default;
    Marker = Maps.Marker;
  } catch (e) {
    console.warn("Failed to load react-native-maps", e);
  }
}

const MAP_SIZE = 1200;

const LANGUAGES = [
  "Español",
  "O'zbek",
  "한국인",
  "Français",
  "Italiano",
  "English",
  "Русский",
  "Deutsch",
  "中文"
];

interface Station {
  id: string;
  deviceId: string;
  name: string;
  distance: string;
  available: number;
  total: number;
  price: string;
  x: number;
  y: number;
  lat: number;
  lng: number;
}

const DEFAULT_MAP_REGION = {
  latitude: 6.6139,
  longitude: 3.3582,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08
};

function computeMapRegion(cabinets: AvailableCabinet[]) {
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

function latLngToMapPosition(
  latitude: number,
  longitude: number,
  bounds: {
    minLat: number;
    maxLat: number;
    minLng: number;
    maxLng: number;
  }
) {
  const padding = 120;
  const latRange = bounds.maxLat - bounds.minLat || 0.01;
  const lngRange = bounds.maxLng - bounds.minLng || 0.01;

  return {
    x:
      padding +
      ((longitude - bounds.minLng) / lngRange) * (MAP_SIZE - padding * 2),
    y:
      padding +
      ((bounds.maxLat - latitude) / latRange) * (MAP_SIZE - padding * 2)
  };
}

function mapCabinetsToStations(cabinets: AvailableCabinet[]): Station[] {
  if (cabinets.length === 0) return [];

  const lats = cabinets.map((cabinet) => cabinet.latitude);
  const lngs = cabinets.map((cabinet) => cabinet.longitude);
  const bounds = {
    minLat: Math.min(...lats),
    maxLat: Math.max(...lats),
    minLng: Math.min(...lngs),
    maxLng: Math.max(...lngs)
  };

  return cabinets.map((cabinet) => {
    const { x, y } = latLngToMapPosition(
      cabinet.latitude,
      cabinet.longitude,
      bounds
    );

    return {
      id: cabinet.id,
      deviceId: cabinet.deviceId,
      name: cabinet.address.split(",")[0]?.trim() || cabinet.address,
      distance: `${cabinet.availableCount} available`,
      available: cabinet.availableCount,
      total: cabinet.availableCount,
      price: "Scan to rent",
      lat: cabinet.latitude,
      lng: cabinet.longitude,
      x,
      y
    };
  });
}

const AnimatedTouchableOpacity =
  Animated.createAnimatedComponent(TouchableOpacity);

export default function DashboardScreen() {
  const router = useRouter();
  const { openRental } = useLocalSearchParams<{ openRental?: string }>();
  const mapRef = useRef<any>(null);
  const { user, signOut } = useAuth();
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const isProcessingScanRef = useRef(false);

  // ── State ────────────────────────────────────────────────────────────────
  const [stationsList, setStationsList] = useState<Station[]>([]);
  const [mapRegion, setMapRegion] = useState(DEFAULT_MAP_REGION);
  const [isLoadingStations, setIsLoadingStations] = useState(true);
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [activeFilter, setActiveFilter] = useState<"all" | "available">("all");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isScanningSuccess, setIsScanningSuccess] = useState(false);
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [hasScanned, setHasScanned] = useState(false);
  const [unlockedSlot, setUnlockedSlot] = useState<number | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [isRentalFormOpen, setIsRentalFormOpen] = useState(false);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [scannedDeviceId, setScannedDeviceId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [drawerView, setDrawerView] = useState<"main" | "account">("main");
  const [isLanguageOpen, setIsLanguageOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState("English");

  // ── Animated values ──────────────────────────────────────────────────────
  const pan = useRef(new Animated.ValueXY()).current;
  const drawerAnim = useRef(new Animated.Value(-290)).current;
  const backdropAnim = useRef(new Animated.Value(0)).current;
  const cardAnim = useRef(new Animated.Value(300)).current;
  const laserAnim = useRef(new Animated.Value(0)).current;
  const toastAnim = useRef(new Animated.Value(-100)).current;
  const contentSlide = useRef(new Animated.Value(0)).current;
  const langSheetAnim = useRef(new Animated.Value(700)).current;
  const langBackdropAnim = useRef(new Animated.Value(0)).current;

  // Blooming Rent button
  const bloomScale1 = useRef(new Animated.Value(1)).current;
  const bloomOpacity1 = useRef(new Animated.Value(0.5)).current;
  const bloomScale2 = useRef(new Animated.Value(1)).current;
  const bloomOpacity2 = useRef(new Animated.Value(0.3)).current;

  // Pulsating user dot
  const pulseScale = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(0.6)).current;

  // ── Bloom animation ──────────────────────────────────────────────────────
  useEffect(() => {
    const makeBloom = (
      scale: Animated.Value,
      opacity: Animated.Value,
      delay: number
    ) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.parallel([
            Animated.timing(scale, {
              toValue: 1.9,
              duration: 1400,
              useNativeDriver: true
            }),
            Animated.timing(opacity, {
              toValue: 0,
              duration: 1400,
              useNativeDriver: true
            })
          ]),
          Animated.parallel([
            Animated.timing(scale, {
              toValue: 1,
              duration: 0,
              useNativeDriver: true
            }),
            Animated.timing(opacity, {
              toValue: delay === 0 ? 0.5 : 0.3,
              duration: 0,
              useNativeDriver: true
            })
          ])
        ])
      );
    makeBloom(bloomScale1, bloomOpacity1, 0).start();
    makeBloom(bloomScale2, bloomOpacity2, 700).start();
  }, []);

  // ── Pulse animation ──────────────────────────────────────────────────────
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
  }, []);

  // ── Center map on mount (web only) ───────────────────────────────────────
  useEffect(() => {
    if (Platform.OS === "web") {
      const { width, height } = Dimensions.get("window");
      pan.setValue({ x: width / 2 - 600, y: height / 2 - 600 });
    }
  }, []);

  // ── Pan responder (web mock map dragging) ────────────────────────────────
  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        // @ts-ignore
        pan.setOffset({ x: pan.x._value, y: pan.y._value });
        pan.setValue({ x: 0, y: 0 });
      },
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], {
        useNativeDriver: false
      }),
      onPanResponderRelease: () => {
        pan.flattenOffset();
        // @ts-ignore
        const cx = pan.x._value;
        // @ts-ignore
        const cy = pan.y._value;
        const { width, height } = Dimensions.get("window");
        Animated.spring(pan, {
          toValue: {
            x: Math.min(0, Math.max(-(MAP_SIZE - width), cx)),
            y: Math.min(0, Math.max(-(MAP_SIZE - height), cy))
          },
          useNativeDriver: false
        }).start();
      }
    })
  ).current;

  // ── Toast ────────────────────────────────────────────────────────────────
  const showToast = (message: string) => {
    setToastMessage(message);
    Animated.sequence([
      Animated.timing(toastAnim, {
        toValue: 60,
        duration: 350,
        useNativeDriver: true
      }),
      Animated.delay(2200),
      Animated.timing(toastAnim, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true
      })
    ]).start(() => setToastMessage(null));
  };

  const loadAvailableStations = async () => {
    setIsLoadingStations(true);
    try {
      const cabinets = await fetchAvailableCabinets();
      const stations = mapCabinetsToStations(cabinets);
      const region = computeMapRegion(cabinets);
      setStationsList(stations);
      setMapRegion(region);
      mapRef.current?.animateToRegion(region, 600);
    } catch (error) {
      showToast(
        error instanceof Error
          ? error.message
          : "Could not load available stations."
      );
    } finally {
      setIsLoadingStations(false);
    }
  };

  useEffect(() => {
    loadAvailableStations();
  }, []);

  useEffect(() => {
    if (openRental && user?.token) {
      setScannedDeviceId(openRental);
      setIsRentalFormOpen(true);
    }
  }, [openRental, user?.token]);

  // ── GPS recenter ─────────────────────────────────────────────────────────
  const handleGPSRecenter = () => {
    if (Platform.OS === "web") {
      const { width, height } = Dimensions.get("window");
      Animated.spring(pan, {
        toValue: { x: width / 2 - 600, y: height / 2 - 600 },
        useNativeDriver: false
      }).start();
    } else {
      mapRef.current?.animateToRegion(mapRegion, 1000);
    }
    showToast("Centered map on stations");
  };

  // ── Drawer ───────────────────────────────────────────────────────────────
  const openDrawer = () => {
    setDrawerView("main");
    contentSlide.setValue(0);
    setIsDrawerOpen(true);
    Animated.parallel([
      Animated.timing(drawerAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true
      }),
      Animated.timing(backdropAnim, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true
      })
    ]).start();
  };

  const closeDrawer = () => {
    Animated.parallel([
      Animated.timing(drawerAnim, {
        toValue: -290,
        duration: 250,
        useNativeDriver: true
      }),
      Animated.timing(backdropAnim, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true
      })
    ]).start(() => {
      setIsDrawerOpen(false);
      setDrawerView("main");
      contentSlide.setValue(0);
    });
  };

  const openAccountPanel = () => {
    setDrawerView("account");
    Animated.timing(contentSlide, {
      toValue: -290,
      duration: 260,
      useNativeDriver: true
    }).start();
  };

  const closeAccountPanel = () => {
    Animated.timing(contentSlide, {
      toValue: 0,
      duration: 260,
      useNativeDriver: true
    }).start(() => setDrawerView("main"));
  };

  // ── Station card ─────────────────────────────────────────────────────────
  const showStationCard = (station: Station) => {
    setSelectedStation(station);
    Animated.spring(cardAnim, {
      toValue: 0,
      tension: 60,
      friction: 8,
      useNativeDriver: true
    }).start();
  };

  const hideStationCard = () => {
    Animated.timing(cardAnim, {
      toValue: 300,
      duration: 200,
      useNativeDriver: true
    }).start(() => setSelectedStation(null));
  };

  // ── Filter ───────────────────────────────────────────────────────────────
  const handleToggleFilter = () => {
    setActiveFilter((prev) => {
      const next = prev === "all" ? "available" : "all";
      showToast(
        next === "available"
          ? "Showing available stations only"
          : "Showing all stations"
      );
      return next;
    });
  };

  // ── Language sheet ───────────────────────────────────────────────────────
  const openLanguageSheet = () => {
    setIsLanguageOpen(true);
    Animated.parallel([
      Animated.timing(langSheetAnim, {
        toValue: 0,
        duration: 320,
        useNativeDriver: true
      }),
      Animated.timing(langBackdropAnim, {
        toValue: 1,
        duration: 320,
        useNativeDriver: true
      })
    ]).start();
  };

  const closeLanguageSheet = () => {
    Animated.parallel([
      Animated.timing(langSheetAnim, {
        toValue: 700,
        duration: 260,
        useNativeDriver: true
      }),
      Animated.timing(langBackdropAnim, {
        toValue: 0,
        duration: 260,
        useNativeDriver: true
      })
    ]).start(() => setIsLanguageOpen(false));
  };

  const handleSelectLanguage = (lang: string) => {
    setSelectedLanguage(lang);
    closeLanguageSheet();
    showToast(`Language changed to ${lang}`);
  };

  // ── Scanner ──────────────────────────────────────────────────────────────
  const resetScannerState = () => {
    setHasScanned(false);
    setIsUnlocking(false);
    setUnlockedSlot(null);
    setScanError(null);
    isProcessingScanRef.current = false;
  };

  const closeScanner = () => {
    setIsScannerOpen(false);
    setIsScanningSuccess(false);
    resetScannerState();
  };

  const handleOpenScanner = async () => {
    if (Platform.OS !== "web") {
      if (!cameraPermission?.granted) {
        const result = await requestCameraPermission();
        if (!result.granted) {
          showToast("Camera permission is required to scan station QR codes.");
          return;
        }
      }
    }

    resetScannerState();
    setIsScannerOpen(true);
    setIsScanningSuccess(false);
  };

  useEffect(() => {
    if (isScannerOpen) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(laserAnim, {
            toValue: 210,
            duration: 2000,
            useNativeDriver: true
          }),
          Animated.timing(laserAnim, {
            toValue: 0,
            duration: 2000,
            useNativeDriver: true
          })
        ])
      ).start();
    } else {
      laserAnim.setValue(0);
    }
  }, [isScannerOpen]);

  const handleUnlockSuccess = (slot: number) => {
    setIsScanningSuccess(true);
    setUnlockedSlot(slot);
    const targetDeviceId = selectedStation?.deviceId ?? scannedDeviceId;
    setStationsList((prev) =>
      prev.map((s) => {
        if (targetDeviceId && s.deviceId === targetDeviceId && s.available > 0) {
          const nextAvailable = s.available - 1;
          const updated = {
            ...s,
            available: nextAvailable,
            total: Math.max(s.total - 1, 0),
            distance: `${nextAvailable} available`
          };
          if (selectedStation?.deviceId === s.deviceId) {
            setSelectedStation(updated);
          }
          return updated;
        }
        return s;
      })
    );
    setTimeout(() => {
      closeScanner();
      showToast(`Scan successful! Unlocked power bank in slot #${slot}.`);
    }, 2200);
  };

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    if (isProcessingScanRef.current || hasScanned || isScanningSuccess) {
      return;
    }

    isProcessingScanRef.current = true;
    setHasScanned(true);
    setScanError(null);

    const deviceId = parseDeviceIdFromQr(data);
    if (!deviceId) {
      isProcessingScanRef.current = false;
      setHasScanned(false);
      const message =
        "Invalid QR code. Could not find a device ID in the scanned link.";
      setScanError(message);
      showToast(message);
      return;
    }

    closeScanner();
    setScannedDeviceId(deviceId);
    setIsRentalFormOpen(true);
    isProcessingScanRef.current = false;
  };

  const closeRentalFlow = () => {
    setIsRentalFormOpen(false);
    setScannedDeviceId(null);
    setIsProcessingPayment(false);
  };

  const handleRentalFormContinue = async (formData: RentalFormData) => {
    if (!user?.token) {
      showToast("Please sign in to continue with payment.");
      return;
    }

    setIsProcessingPayment(true);
    try {
      const rentResult = await initRent(
        {
          deviceId: formData.deviceId,
          email: formData.email,
          hours: formData.duration.hours
        },
        user.token
      );

      setIsRentalFormOpen(false);
      setIsProcessingPayment(false);

      await openPaymentCheckout(rentResult.authorization_url);

      showToast(
        `Payment started. Reference: ${rentResult.reference}. Complete checkout to release your power bank.`
      );
      closeRentalFlow();
    } catch (error) {
      setIsProcessingPayment(false);
      const message =
        error instanceof RentalApiError
          ? error.message
          : "Could not start payment. Please try again.";
      showToast(message);
    }
  };

  const handleLogout = async () => {
    closeDrawer();
    await signOut();
    router.replace("/accountopening");
  };

  // Dev-only placeholder: faked a successful scan without a camera or backend.
  // const handleSimulateScan = () => {
  //   handleUnlockSuccess(3);
  // };

  const filteredStations = stationsList.filter((s) =>
    activeFilter === "available" ? s.available > 0 : true
  );

  // ── Map renderer ─────────────────────────────────────────────────────────
  const renderMap = () => {
    if (Platform.OS === "web" || !MapView) {
      return (
        <Animated.View
          style={[
            styles.mapContainer,
            { transform: pan.getTranslateTransform() }
          ]}
          {...panResponder.panHandlers}
        >
          <View style={styles.mapBase} />
          {/* Parks */}
          <View
            style={[
              styles.park,
              { left: 80, top: 120, width: 280, height: 200 }
            ]}
          />
          <View
            style={[
              styles.park,
              { left: 450, top: 580, width: 180, height: 100 }
            ]}
          />
          <View
            style={[
              styles.park,
              { left: 100, top: 850, width: 250, height: 250 }
            ]}
          />
          {/* Water */}
          <View
            style={[
              styles.water,
              { left: 800, top: 600, width: 350, height: 180 }
            ]}
          />
          <View
            style={[styles.water, { left: 0, top: 0, width: 1200, height: 60 }]}
          />
          {/* Buildings */}
          <View
            style={[
              styles.building,
              { left: 450, top: 100, width: 200, height: 120 }
            ]}
          />
          <View
            style={[
              styles.building,
              { left: 700, top: 120, width: 250, height: 200 }
            ]}
          />
          <View
            style={[
              styles.building,
              { left: 80, top: 400, width: 280, height: 120 }
            ]}
          />
          <View
            style={[
              styles.building,
              { left: 80, top: 600, width: 280, height: 200 }
            ]}
          />
          <View
            style={[
              styles.building,
              { left: 700, top: 380, width: 200, height: 180 }
            ]}
          />
          {/* Roads */}
          <View
            style={[
              styles.road,
              { left: 0, top: 280, width: 1200, height: 40 }
            ]}
          />
          <View
            style={[
              styles.road,
              { left: 0, top: 520, width: 1200, height: 44 }
            ]}
          />
          <View
            style={[
              styles.road,
              { left: 0, top: 800, width: 1200, height: 40 }
            ]}
          />
          <View
            style={[
              styles.road,
              { left: 380, top: 60, width: 44, height: 1140 }
            ]}
          />
          <View
            style={[
              styles.road,
              { left: 650, top: 60, width: 40, height: 1140 }
            ]}
          />
          <View
            style={[
              styles.road,
              { left: 950, top: 60, width: 36, height: 1140 }
            ]}
          />
          {/* Road names */}
          <Text style={[styles.roadName, { left: 150, top: 292 }]}>
            Jiaomin Ln
          </Text>
          <Text style={[styles.roadName, { left: 450, top: 532 }]}>
            Qianmen E St
          </Text>
          <Text style={[styles.roadName, { left: 750, top: 812 }]}>
            W Damochang St
          </Text>
          <Text
            style={[
              styles.roadName,
              { left: 390, top: 650, transform: [{ rotate: "90deg" }] }
            ]}
          >
            Guangchang East Side Rd
          </Text>
          <Text
            style={[
              styles.roadName,
              { left: 660, top: 400, transform: [{ rotate: "90deg" }] }
            ]}
          >
            Qianmen E Rd
          </Text>
          {/* Landmarks */}
          <Text style={[styles.landmarkLabel, { left: 480, top: 120 }]}>
            Xindalu
          </Text>
          <Text style={[styles.landmarkLabel, { left: 710, top: 140 }]}>
            Tian'an Kaifulai Shopping Center
          </Text>
          <Text style={[styles.landmarkLabel, { left: 710, top: 390 }]}>
            Quanjude Restaurant
          </Text>
          <Text style={[styles.landmarkLabel, { left: 150, top: 650 }]}>
            Zhengyang Bridge
          </Text>
          <Text style={[styles.landmarkLabel, { left: 150, top: 900 }]}>
            Miniso Beijing
          </Text>
          {/* User dot */}
          <View style={styles.userLocationContainer}>
            <Animated.View
              style={[
                styles.userPulse,
                { transform: [{ scale: pulseScale }], opacity: pulseOpacity }
              ]}
            />
            <View style={styles.userDot} />
          </View>
          {/* Station markers */}
          {filteredStations.map((station) => (
            <TouchableOpacity
              key={station.id}
              style={[
                styles.stationMarker,
                {
                  left: station.x - 22,
                  top: station.y - 22,
                  backgroundColor: station.available > 0 ? "#00ff88" : "#ff4d4d"
                }
              ]}
              activeOpacity={0.8}
              onPress={() => showStationCard(station)}
            >
              <MaterialCommunityIcons name="qrcode" size={20} color={station.available > 0 ? "#000000" : "#ffffff"} />
            </TouchableOpacity>
          ))}
        </Animated.View>
      );
    }

    return (
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFillObject}
        initialRegion={mapRegion}
        showsUserLocation={false}
      >
        <Marker
          coordinate={{
            latitude: mapRegion.latitude,
            longitude: mapRegion.longitude
          }}
          anchor={{ x: 0.5, y: 0.5 }}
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
        </Marker>
        {filteredStations.map((station) => (
          <Marker
            key={station.id}
            coordinate={{ latitude: station.lat, longitude: station.lng }}
            onPress={() => showStationCard(station)}
            anchor={{ x: 0.5, y: 0.5 }}
          >
            <View
              style={[
                styles.stationMarkerPin,
                {
                  backgroundColor: station.available > 0 ? "#00ff88" : "#ff4d4d"
                }
              ]}
            >
              <MaterialCommunityIcons name="qrcode" size={16} color={station.available > 0 ? "#000000" : "#ffffff"} />
            </View>
          </Marker>
        ))}
      </MapView>
    );
  };

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="dark" />

      {renderMap()}

      {isLoadingStations ? (
        <View style={styles.stationsLoadingOverlay} pointerEvents="none">
          <ActivityIndicator size="large" color="#00ff88" />
        </View>
      ) : null}

      {/* ── Floating controls ── */}
      <View style={styles.controlsOverlay} pointerEvents="box-none">
        {!isDrawerOpen && (
          <TouchableOpacity style={styles.menuBtn} onPress={openDrawer}>
            <Ionicons name="menu" size={24} color="#00ff88" />
          </TouchableOpacity>
        )}

        {!isDrawerOpen && (
          <>
            <TouchableOpacity style={styles.searchBtn}>
              <Ionicons name="search" size={22} color="#00ff88" />
            </TouchableOpacity>

            <View style={styles.bottomRightGroup} pointerEvents="box-none">
              <TouchableOpacity
                style={[
                  styles.roundBtn,
                  activeFilter === "available" && styles.roundBtnActive
                ]}
                onPress={handleToggleFilter}
              >
                <Ionicons
                  name="funnel"
                  size={20}
                  color={activeFilter === "available" ? "#000000" : "#ffffff"}
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.roundBtn}
                onPress={handleGPSRecenter}
              >
                <Ionicons name="locate" size={20} color="#ffffff" />
              </TouchableOpacity>
            </View>

            {/* Station detail card */}
            {selectedStation && (
              <Animated.View
                style={[
                  styles.detailsCard,
                  { transform: [{ translateY: cardAnim }] }
                ]}
              >
                <View style={styles.cardHeader}>
                  <View style={styles.cardTitleCol}>
                    <Text style={styles.stationTitle} numberOfLines={1}>
                      {selectedStation.name}
                    </Text>
                    <Text style={styles.stationDistance}>
                      {selectedStation.distance}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.closeCardBtn}
                    onPress={hideStationCard}
                  >
                    <Ionicons name="close" size={20} color="rgba(255,255,255,0.6)" />
                  </TouchableOpacity>
                </View>
                <View style={styles.cardDivider} />
                <View style={styles.cardInfoRow}>
                  <View style={styles.cardInfoCol}>
                    <Text style={styles.infoLabel}>Available Power Banks</Text>
                    <View style={styles.powerBankCountRow}>
                      <Ionicons
                        name="battery-charging"
                        size={22}
                        color="#00ff88"
                      />
                      <Text style={styles.powerBankCountText}>
                        {selectedStation.available}
                        <Text style={styles.powerBankTotal}>
                          {" "}
                          / {selectedStation.total}
                        </Text>
                      </Text>
                    </View>
                  </View>
                  <View style={styles.cardInfoCol}>
                    <Text style={styles.infoLabel}>Pricing</Text>
                    <Text style={styles.priceText}>
                      {selectedStation.price}
                    </Text>
                  </View>
                </View>
                <View style={styles.progressContainer}>
                  <View style={styles.progressBarBg}>
                    <View
                      style={[
                        styles.progressBarFill,
                        {
                          width:
                            `${(selectedStation.available / selectedStation.total) * 100}%` as any,
                          backgroundColor:
                            selectedStation.available > 4
                              ? "#00ff88"
                              : selectedStation.available > 0
                                ? "#ffaa00"
                                : "#ff4d4d"
                        }
                      ]}
                    />
                  </View>
                </View>
                <View style={styles.portsRow}>
                  {["Type-C", "Lightning", "Micro-USB"].map((p) => (
                    <View key={p} style={styles.portPill}>
                      <Text style={styles.portText}>{p}</Text>
                    </View>
                  ))}
                </View>
              </Animated.View>
            )}

            {/* Rent button */}
            <View style={styles.rentButtonContainer} pointerEvents="box-none">
              <Animated.View
                style={[
                  styles.bloomRing,
                  {
                    transform: [{ scale: bloomScale1 }],
                    opacity: bloomOpacity1
                  }
                ]}
                pointerEvents="none"
              />
              <Animated.View
                style={[
                  styles.bloomRing,
                  {
                    transform: [{ scale: bloomScale2 }],
                    opacity: bloomOpacity2
                  }
                ]}
                pointerEvents="none"
              />
              <TouchableOpacity
                style={styles.rentBtnInner}
                activeOpacity={0.8}
                onPress={handleOpenScanner}
              >
                <MaterialCommunityIcons
                  name="qrcode-scan"
                  size={28}
                  color="#fff"
                />
                <Text style={styles.rentText}>Rent</Text>
              </TouchableOpacity>
            </View>
          </>
        )}
      </View>

      {/* ── Side drawer ── */}
      {isDrawerOpen && (
        <View style={StyleSheet.absoluteFillObject}>
          <AnimatedTouchableOpacity
            style={[styles.drawerBackdrop, { opacity: backdropAnim }]}
            activeOpacity={1}
            onPress={closeDrawer}
          />
          {/* No border radius — squared edges */}
          <Animated.View
            style={[
              styles.drawerMenuContainer,
              { transform: [{ translateX: drawerAnim }] }
            ]}
          >
            <View style={styles.drawerClip}>
              <Animated.View
                style={[
                  styles.drawerPanelRow,
                  { transform: [{ translateX: contentSlide }] }
                ]}
              >
                {/* Panel 1 — Main */}
                <SafeAreaView
                  style={styles.drawerSafeArea}
                  edges={["top", "bottom"]}
                >
                  <Text style={styles.drawerTitle} className="font-orelega-one">
                    Same Charge
                  </Text>
                  <View style={styles.drawerList}>
                    <TouchableOpacity
                      style={styles.drawerItem}
                      activeOpacity={0.6}
                      onPress={openAccountPanel}
                    >
                      <View style={styles.drawerItemLeft}>
                        <Ionicons
                          name="person-outline"
                          size={22}
                          color="#00ff88"
                        />
                        <Text style={styles.drawerItemText}>Account</Text>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color="#9CA3AF"
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.drawerItem}
                      activeOpacity={0.6}
                      onPress={closeDrawer}
                    >
                      <View style={styles.drawerItemLeft}>
                        <Ionicons
                          name="card-outline"
                          size={22}
                          color="#00ff88"
                        />
                        <Text style={styles.drawerItemText}>Passes</Text>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color="#9CA3AF"
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.drawerItem}
                      activeOpacity={0.6}
                      onPress={closeDrawer}
                    >
                      <View style={styles.drawerItemLeft}>
                        <Ionicons
                          name="share-social-outline"
                          size={22}
                          color="#00ff88"
                        />
                        <Text style={styles.drawerItemText}>
                          Referral Reward
                        </Text>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color="#9CA3AF"
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.drawerItem}
                      activeOpacity={0.6}
                      onPress={closeDrawer}
                    >
                      <View style={styles.drawerItemLeft}>
                        <Ionicons
                          name="help-circle-outline"
                          size={22}
                          color="#00ff88"
                        />
                        <Text style={styles.drawerItemText}>Help & Legal</Text>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color="#9CA3AF"
                      />
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={styles.drawerItem}
                      activeOpacity={0.6}
                      onPress={handleLogout}
                    >
                      <View style={styles.drawerItemLeft}>
                        <Ionicons
                          name="log-out-outline"
                          size={22}
                          color="#ff6b6b"
                        />
                        <Text style={[styles.drawerItemText, styles.logoutText]}>
                          Logout
                        </Text>
                      </View>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.drawerFooter}>
                    <TouchableOpacity
                      style={styles.languageSelector}
                      activeOpacity={0.7}
                      onPress={openLanguageSheet}
                    >
                      <Ionicons
                        name="globe-outline"
                        size={18}
                        color="#00ff88"
                      />
                      <Text style={styles.languageText}>
                        {selectedLanguage}
                      </Text>
                      <Ionicons name="chevron-down" size={14} color="white" />
                    </TouchableOpacity>
                  </View>
                </SafeAreaView>

                {/* Panel 2 — Account */}
                <SafeAreaView
                  style={styles.drawerSafeArea}
                  edges={["top", "bottom"]}
                >
                  <View style={styles.accountPanelHeader}>
                    <TouchableOpacity
                      onPress={closeAccountPanel}
                      activeOpacity={0.7}
                      style={styles.accountBackBtn}
                    >
                      <Ionicons name="chevron-back" size={22} color="white" />
                    </TouchableOpacity>
                    <Text className="font-medium text-2xl text-white">Account</Text>
                  </View>
                  <View style={styles.drawerList}>
                    {[
                      { label: "Rent History", icon: "time-outline" as const },
                      { label: "My Wallet", icon: "wallet-outline" as const },
                      {
                        label: "Payment Methods",
                        icon: "card-outline" as const
                      },
                      { label: "Profile", icon: "person-outline" as const }
                    ].map((item, i, arr) => (
                      <TouchableOpacity
                        key={item.label}
                        style={[
                          styles.drawerItem,
                          i < arr.length - 1 && styles.drawerItemBorder
                        ]}
                        activeOpacity={0.6}
                        onPress={() => {
                          closeDrawer();
                          setTimeout(() => router.push("/accountopening"), 300);
                        }}
                      >
                        <View style={styles.drawerItemLeft}>
                          <View style={styles.drawerSubIcon}>
                            <Ionicons
                              name={item.icon}
                              size={18}
                              color="#00ff88"
                            />
                          </View>
                          <Text style={styles.drawerItemText}>
                            {item.label}
                          </Text>
                        </View>
                        <Ionicons
                          name="chevron-forward"
                          size={18}
                          color="#9CA3AF"
                        />
                      </TouchableOpacity>
                    ))}
                  </View>
                  <View style={styles.drawerFooter}>
                    <TouchableOpacity
                      style={styles.languageSelector}
                      activeOpacity={0.7}
                      onPress={openLanguageSheet}
                    >
                      <Ionicons
                        name="globe-outline"
                        size={18}
                        color="#00ff88"
                      />
                      <Text style={styles.languageText}>
                        {selectedLanguage}
                      </Text>
                      <Ionicons name="chevron-down" size={14} color="white" />
                    </TouchableOpacity>
                  </View>
                </SafeAreaView>
              </Animated.View>
            </View>
          </Animated.View>
        </View>
      )}

      {/* ── Language bottom sheet ── */}
      {isLanguageOpen && (
        <View style={StyleSheet.absoluteFillObject} pointerEvents="box-none">
          <AnimatedTouchableOpacity
            style={[styles.drawerBackdrop, { opacity: langBackdropAnim }]}
            activeOpacity={1}
            onPress={closeLanguageSheet}
          />
          <Animated.View
            style={[
              styles.langSheet,
              { transform: [{ translateY: langSheetAnim }] }
            ]}
          >
            <SafeAreaView edges={["bottom"]}>
              {/* Handle */}
              <View style={styles.langHandle} />
              {/* Header */}
              <View style={styles.langHeader}>
                <Text
                  style={styles.langHeaderTitle}
                  className="font-orelega-one"
                >
                  Same Charge
                </Text>
                <TouchableOpacity
                  style={styles.langCloseBtn}
                  onPress={closeLanguageSheet}
                >
                  <Ionicons name="close" size={20} color="#000" />
                </TouchableOpacity>
              </View>
              {/* Language list */}
              <ScrollView
                style={styles.langList}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 32 }}
              >
                {LANGUAGES.map((lang) => {
                  const isSelected = lang === selectedLanguage;
                  return (
                    <TouchableOpacity
                      key={lang}
                      style={[
                        styles.langItem,
                        isSelected && styles.langItemSelected
                      ]}
                      activeOpacity={0.7}
                      onPress={() => handleSelectLanguage(lang)}
                    >
                      <Text
                        style={[
                          styles.langItemText,
                          isSelected && styles.langItemTextSelected
                        ]}
                      >
                        {lang}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </SafeAreaView>
          </Animated.View>
        </View>
      )}

      {/* ── Toast ── */}
      {toastMessage && (
        <Animated.View
          style={[styles.toastBox, { transform: [{ translateY: toastAnim }] }]}
        >
          <Text style={styles.toastText}>{toastMessage}</Text>
        </Animated.View>
      )}

      {/* ── QR Scanner modal ── */}
      <Modal
        visible={isScannerOpen}
        animationType="slide"
        transparent
        onRequestClose={closeScanner}
      >
        <View style={styles.scannerModalOverlay}>
          <SafeAreaView style={styles.scannerSafeArea}>
            <View style={styles.scannerHeader}>
              <TouchableOpacity
                style={styles.scannerCloseBtn}
                onPress={closeScanner}
              >
                <Ionicons name="arrow-back" size={24} color="#fff" />
              </TouchableOpacity>
              <Text style={styles.scannerTitle}>Scan QR Code</Text>
              <View style={{ width: 40 }} />
            </View>
            {!isScanningSuccess ? (
              <View style={styles.scannerMainArea}>
                <Text style={styles.scannerInstructions}>
                  Align the QR code on the Same-Charge station inside the square
                  box
                </Text>
                <View style={styles.scanTargetFrame}>
                  {Platform.OS !== "web" ? (
                    <CameraView
                      style={styles.scannerCamera}
                      facing="back"
                      barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                      onBarcodeScanned={
                        hasScanned ? undefined : handleBarcodeScanned
                      }
                    />
                  ) : (
                    <View style={styles.scannerCameraFallback}>
                      <Text style={styles.scannerCameraFallbackText}>
                        QR scanning requires the mobile app on a physical device.
                      </Text>
                    </View>
                  )}
                  <View
                    style={[
                      styles.cornerBracket,
                      { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4 }
                    ]}
                  />
                  <View
                    style={[
                      styles.cornerBracket,
                      {
                        top: 0,
                        right: 0,
                        borderTopWidth: 4,
                        borderRightWidth: 4
                      }
                    ]}
                  />
                  <View
                    style={[
                      styles.cornerBracket,
                      {
                        bottom: 0,
                        left: 0,
                        borderBottomWidth: 4,
                        borderLeftWidth: 4
                      }
                    ]}
                  />
                  <View
                    style={[
                      styles.cornerBracket,
                      {
                        bottom: 0,
                        right: 0,
                        borderBottomWidth: 4,
                        borderRightWidth: 4
                      }
                    ]}
                  />
                  <Animated.View
                    style={[
                      styles.scanLaserLine,
                      { transform: [{ translateY: laserAnim }] }
                    ]}
                  />
                </View>
                {scanError ? (
                  <Text style={styles.scannerErrorText}>{scanError}</Text>
                ) : null}
                {/* Dev-only: simulate a scan without camera/backend
                <TouchableOpacity
                  style={styles.simulateScanBtn}
                  activeOpacity={0.8}
                  onPress={handleSimulateScan}
                >
                  <Text style={styles.simulateScanText}>
                    Simulate Successful QR Scan
                  </Text>
                </TouchableOpacity>
                */}
              </View>
            ) : (
              <View style={styles.successScanContainer}>
                <View style={styles.successCheckCircle}>
                  <Ionicons name="checkmark-sharp" size={60} color="#00ff88" />
                </View>
                <Text style={styles.successMainTitle}>Rental Confirmed!</Text>
                <Text style={styles.successSubtext}>
                  Please retrieve your power bank from slot #
                  {unlockedSlot ?? "—"} at the station
                </Text>
              </View>
            )}
          </SafeAreaView>
        </View>
      </Modal>

      {/* ── Rental form (after QR scan) ── */}
      {scannedDeviceId ? (
        <RentalFormModal
          visible={isRentalFormOpen}
          deviceId={scannedDeviceId}
          userName={user?.name}
          userEmail={user?.email}
          isSubmitting={isProcessingPayment}
          onClose={closeRentalFlow}
          onContinue={handleRentalFormContinue}
          onSignInRequired={() => {
            setIsRentalFormOpen(false);
            router.push({
              pathname: "/signin-email",
              params: {
                returnToRental: "1",
                deviceId: scannedDeviceId
              }
            });
          }}
        />
      ) : null}

      {isProcessingPayment ? (
        <View style={styles.paymentLoadingOverlay}>
          <ActivityIndicator size="large" color="#00ff88" />
          <Text style={styles.paymentLoadingText}>Starting payment...</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#050505" },
  stationsLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(5, 5, 5, 0.35)",
    zIndex: 2
  },
  paymentLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0, 0, 0, 0.75)",
    zIndex: 200,
    gap: 12
  },
  paymentLoadingText: {
    color: "#fff",
    fontSize: 15,
    fontFamily: "Geist Medium"
  },
  logoutText: {
    color: "#ff6b6b"
  },
  mapContainer: { width: MAP_SIZE, height: MAP_SIZE, position: "absolute" },
  mapBase: { ...StyleSheet.absoluteFillObject, backgroundColor: "#090d16" },
  park: { position: "absolute", backgroundColor: "#0d251d", borderRadius: 12 },
  water: { position: "absolute", backgroundColor: "#0d2d44", borderRadius: 8 },
  building: {
    position: "absolute",
    backgroundColor: "#131b2c",
    borderWidth: 1,
    borderColor: "#1b2336",
    borderRadius: 6
  },
  road: {
    position: "absolute",
    backgroundColor: "#1b2336",
    borderColor: "#25304a",
    borderWidth: 1
  },
  roadName: {
    position: "absolute",
    fontSize: 9,
    fontFamily: "Geist Medium",
    color: "#5c6f84",
    textTransform: "uppercase"
  },
  landmarkLabel: {
    position: "absolute",
    fontSize: 10,
    fontFamily: "Geist-Bold",
    fontWeight: "bold",
    color: "#8e9cb2",
    textAlign: "center",
    maxWidth: 120
  },
  userLocationContainer: {
    position: "absolute",
    left: 600,
    top: 600,
    width: 40,
    height: 40,
    transform: [{ translateX: -20 }, { translateY: -20 }],
    alignItems: "center",
    justifyContent: "center"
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
    borderColor: "#050505",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2
  },
  stationMarker: {
    position: "absolute",
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#050505",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 4,
    elevation: 4
  },
  stationMarkerPin: {
    width: 38,
    height: 38,
    borderRadius: 19,
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 3,
    borderColor: "#050505",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 4,
    elevation: 4
  },
  controlsOverlay: { ...StyleSheet.absoluteFillObject, zIndex: 10 },
  menuBtn: {
    position: "absolute",
    top: 54,
    left: 18,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#1a1a1a",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 4
  },
  searchBtn: {
    position: "absolute",
    top: 54,
    right: 18,
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#1a1a1a",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 4
  },
  bottomRightGroup: {
    position: "absolute",
    bottom: 110,
    right: 18,
    alignItems: "center"
  },
  roundBtn: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: "#1a1a1a",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    justifyContent: "center",
    alignItems: "center",
    marginVertical: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 4
  },
  roundBtnActive: { backgroundColor: "#00ff88" },
  rentButtonContainer: {
    position: "absolute",
    bottom: 24,
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
    height: 96
  },
  bloomRing: {
    position: "absolute",
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "rgba(0, 255, 136, 0.45)"
  },
  rentBtnInner: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "#00ff88",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 5
  },
  rentText: {
    color: "#000000",
    fontSize: 13,
    fontFamily: "Geist Bold",
    fontWeight: "bold",
    marginTop: 2
  },
  detailsCard: {
    position: "absolute",
    bottom: 136,
    left: 16,
    right: 16,
    backgroundColor: "rgba(20, 20, 20, 0.95)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 18,
    padding: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 6
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center"
  },
  cardTitleCol: { flex: 1, paddingRight: 12 },
  stationTitle: {
    fontSize: 18,
    fontFamily: "Geist Bold",
    fontWeight: "700",
    color: "#ffffff"
  },
  stationDistance: {
    fontSize: 13,
    fontFamily: "Geist",
    color: "rgba(255, 255, 255, 0.6)",
    marginTop: 2
  },
  closeCardBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    justifyContent: "center",
    alignItems: "center"
  },
  cardDivider: { height: 1, backgroundColor: "rgba(255, 255, 255, 0.08)", marginVertical: 12 },
  cardInfoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 4
  },
  cardInfoCol: { flex: 1 },
  infoLabel: {
    fontSize: 11,
    fontFamily: "Geist Medium",
    color: "rgba(255, 255, 255, 0.4)",
    textTransform: "uppercase"
  },
  powerBankCountRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 6
  },
  powerBankCountText: {
    fontSize: 20,
    fontFamily: "Geist Bold",
    fontWeight: "700",
    color: "#ffffff",
    marginLeft: 6
  },
  powerBankTotal: { fontSize: 14, fontFamily: "Geist", color: "rgba(255, 255, 255, 0.4)" },
  priceText: {
    fontSize: 20,
    fontFamily: "Geist Bold",
    fontWeight: "700",
    color: "#00ff88",
    marginTop: 6
  },
  progressContainer: { marginTop: 14, marginBottom: 8 },
  progressBarBg: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    overflow: "hidden"
  },
  progressBarFill: { height: "100%", borderRadius: 3 },
  portsRow: { flexDirection: "row", marginTop: 12 },
  portPill: {
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginRight: 8
  },
  portText: { fontSize: 11, fontFamily: "Geist Medium", color: "rgba(255, 255, 255, 0.7)" },
  drawerBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.7)"
  },
  // ── Squared drawer — no border radius ──
  drawerMenuContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    width: 290,
    backgroundColor: "rgba(10, 10, 10, 0.98)",
    borderRightWidth: 1,
    borderRightColor: "rgba(255, 255, 255, 0.08)",
    shadowColor: "#000",
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 8,
    overflow: "hidden"
  },
  drawerClip: { flex: 1, overflow: "hidden" },
  drawerPanelRow: { flex: 1, flexDirection: "row", width: 580 },
  drawerSafeArea: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 48,
    paddingBottom: 24,
    justifyContent: "space-between"
  },
  drawerTitle: {
    fontSize: 37,
    fontWeight: "bold",
    color: "#00ff88",
    marginBottom: 40
  },
  drawerList: { flex: 1 },
  drawerItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 18
  },
  drawerItemBorder: { borderBottomWidth: 1, borderBottomColor: "rgba(255, 255, 255, 0.08)" },
  drawerItemLeft: { flexDirection: "row", alignItems: "center" },
  drawerItemText: {
    fontSize: 16,
    fontFamily: "Geist Medium",
    color: "#ffffff",
    marginLeft: 16
  },
  accountPanelHeader: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 32
  },
  accountBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12
  },
  accountPanelTitle: {
    fontSize: 20,
    fontFamily: "Geist Bold",
    fontWeight: "200",
    color: "#ffffff"
  },
  drawerSubIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(0, 255, 136, 0.05)",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 4
  },
  drawerFooter: { paddingTop: 16 },
  languageSelector: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 24,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)"
  },
  languageText: {
    fontSize: 14,
    fontFamily: "Geist Medium",
    color: "#ffffff",
    marginHorizontal: 8
  },
  // ── Language sheet ──
  langSheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(20, 20, 20, 0.95)",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    maxHeight: "85%",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 12
  },
  langHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    alignSelf: "center",
    marginTop: 12,
    marginBottom: 4
  },
  langHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 14
  },
  langHeaderTitle: { fontSize: 28, fontWeight: "bold", color: "#00ff88" },
  langCloseBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    justifyContent: "center",
    alignItems: "center"
  },
  langList: { paddingHorizontal: 16 },
  langItem: {
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderRadius: 14,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    paddingVertical: 18,
    paddingHorizontal: 20,
    marginBottom: 10
  },
  langItemSelected: { backgroundColor: "#00ff88" },
  langItemText: { fontSize: 17, color: "rgba(255, 255, 255, 0.6)" },
  langItemTextSelected: { color: "#000000", fontWeight: "600" },
  toastBox: {
    position: "absolute",
    left: 16,
    right: 16,
    backgroundColor: "#121212",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
    zIndex: 100
  },
  toastText: {
    color: "#fff",
    fontSize: 13,
    fontFamily: "Geist Medium",
    textAlign: "center"
  },
  scannerModalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.9)" },
  scannerSafeArea: { flex: 1 },
  scannerHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop:3,
  },
  scannerCloseBtn: { padding: 8},
  scannerTitle: {
    color: "#fff",
    fontSize: 18,
    fontFamily: "Geist Bold",
    fontWeight: "700"
  },
  scannerMainArea: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32
  },
  scannerInstructions: {
    color: "rgba(255, 255, 255, 0.7)",
    fontSize: 15,
    fontFamily: "Geist",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 48
  },
  scanTargetFrame: {
    width: 250,
    height: 250,
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    borderRadius: 12,
    backgroundColor: "#111"
  },
  scannerCamera: {
    ...StyleSheet.absoluteFillObject
  },
  scannerCameraFallback: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 20,
    backgroundColor: "#111"
  },
  scannerCameraFallbackText: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 13,
    fontFamily: "Geist",
    textAlign: "center",
    lineHeight: 20
  },
  scannerLoadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0, 0, 0, 0.55)",
    gap: 12
  },
  scannerLoadingText: {
    color: "#fff",
    fontSize: 14,
    fontFamily: "Geist Medium"
  },
  scannerErrorText: {
    color: "#ff6b6b",
    fontSize: 14,
    fontFamily: "Geist",
    textAlign: "center",
    lineHeight: 20,
    marginTop: 24,
    paddingHorizontal: 16
  },
  cornerBracket: {
    position: "absolute",
    width: 24,
    height: 24,
    borderColor: "#00ff88"
  },
  scanLaserLine: {
    width: "90%",
    height: 3,
    backgroundColor: "#00ff88",
    position: "absolute",
    top: 15,
    shadowColor: "#00ff88",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4
  },
  simulateScanBtn: {
    backgroundColor: "#00ff88",
    borderRadius: 28,
    paddingVertical: 14,
    paddingHorizontal: 28,
    marginTop: 64,
    shadowColor: "#00ff88",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4
  },
  simulateScanText: {
    color: "#000000",
    fontSize: 15,
    fontFamily: "Geist Bold",
    fontWeight: "700"
  },
  successScanContainer: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32
  },
  successCheckCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "rgba(0, 255, 136, 0.15)",
    borderWidth: 4,
    borderColor: "#00ff88",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 28
  },
  successMainTitle: {
    color: "#fff",
    fontSize: 24,
    fontFamily: "Geist Bold",
    fontWeight: "700",
    marginBottom: 12
  },
  successSubtext: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 14,
    fontFamily: "Geist",
    textAlign: "center",
    lineHeight: 20
  }
});
