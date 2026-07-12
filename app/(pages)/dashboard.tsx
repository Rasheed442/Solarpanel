import {
  DashboardMap,
  type DashboardMapHandle
} from "@/components/dashboard-map";
import { ManagerStreetDashboard } from "@/components/manager-street-dashboard";
import { PaymentCheckoutModal } from "@/components/payment-checkout-modal";
import { RentalFormModal } from "@/components/rental-form-modal";
import { useAuth } from "@/contexts/auth-context";
import { useRentalSession } from "@/contexts/rental-session-context";
import {
  fetchManagerStreetCabinets,
  type ManagerStreetCabinet
} from "@/lib/manager-street/api";
import {
  computeMapRegion,
  DEFAULT_MAP_REGION,
  type MapRegion
} from "@/lib/mapbox/map-region";
import {
  fetchAvailableCabinets,
  initRent,
  parseDeviceIdFromQr,
  RentalApiError,
  type AvailableCabinet,
  type RentalFormData
} from "@/lib/rental/unlock-powerbank";
import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Camera, CameraView } from "expo-camera";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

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
  lat: number;
  lng: number;
}

function mapCabinetsToStations(cabinets: AvailableCabinet[]): Station[] {
  return cabinets.map((cabinet) => ({
    id: cabinet.id,
    deviceId: cabinet.deviceId,
    name: cabinet.address.split(",")[0]?.trim() || cabinet.address,
    distance: `${cabinet.availableCount} available`,
    available: cabinet.availableCount,
    total: cabinet.availableCount,
    price: "Scan to rent",
    lat: cabinet.latitude,
    lng: cabinet.longitude
  }));
}

function mapManagerStreetCabinetsToStations(
  cabinets: ManagerStreetCabinet[]
): Station[] {
  return cabinets.map((cabinet) => ({
    id: cabinet.id,
    deviceId: cabinet.deviceId,
    name: cabinet.address.split(",")[0]?.trim() || cabinet.address,
    distance: `${cabinet.powerbanks.filter((pb) => pb.status === "available").length} available`,
    available: cabinet.powerbanks.filter((pb) => pb.status === "available").length,
    total: cabinet.powerbanks.length,
    price: cabinet.pricing.length > 0 ? `₦${cabinet.pricing[0].price}/${cabinet.pricing[0].hours}h` : "Scan to rent",
    lat: cabinet.latitude,
    lng: cabinet.longitude
  }));
}

const AnimatedTouchableOpacity =
  Animated.createAnimatedComponent(TouchableOpacity);

export default function DashboardScreen() {
  const router = useRouter();
  const { openRental } = useLocalSearchParams<{ openRental?: string }>();
  const mapRef = useRef<DashboardMapHandle>(null);
  const { user, signOut } = useAuth();
  const { session, remainingTime, startRentalSession } = useRentalSession();
  const isProcessingScanRef = useRef(false);

  // ── State ────────────────────────────────────────────────────────────────
  const [stationsList, setStationsList] = useState<Station[]>([]);
  const [mapRegion, setMapRegion] = useState<MapRegion>(DEFAULT_MAP_REGION);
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
  const [paymentCheckoutUrl, setPaymentCheckoutUrl] = useState<string | null>(
    null
  );
  const [scannedDeviceId, setScannedDeviceId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [drawerView, setDrawerView] = useState<"main" | "account">("main");
  const [isLanguageOpen, setIsLanguageOpen] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState("English");
  const [pendingRentalData, setPendingRentalData] = useState<RentalFormData | null>(null);
  const [pendingCabinetData, setPendingCabinetData] = useState<AvailableCabinet | null>(null);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  // ── Animated values ──────────────────────────────────────────────────────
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
      if (user?.role === "manager-street") {
        const cabinets = await fetchManagerStreetCabinets(user);
        const stations = mapManagerStreetCabinetsToStations(cabinets);
        const region = computeMapRegion(
          cabinets.map((c) => ({
            id: c.id,
            deviceId: c.deviceId,
            address: c.address,
            latitude: c.latitude,
            longitude: c.longitude,
            availableCount: c.powerbanks.filter((pb) => pb.status === "available").length
          }))
        );
        setStationsList(stations);
        setMapRegion(region);
        mapRef.current?.flyToRegion(region);
      } else {
        const cabinets = await fetchAvailableCabinets();
        const stations = mapCabinetsToStations(cabinets);
        const region = computeMapRegion(cabinets);
        setStationsList(stations);
        setMapRegion(region);
        mapRef.current?.flyToRegion(region);
      }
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
    mapRef.current?.flyToRegion(mapRegion);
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
      const { status } = await Camera.requestCameraPermissionsAsync();
      if (status !== "granted") {
        showToast("Camera permission is required to scan station QR codes.");
        return;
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
    setPaymentCheckoutUrl(null);
    setPendingRentalData(null);
    setPendingCabinetData(null);
  };

  const closePaymentCheckout = () => {
    setPaymentCheckoutUrl(null);
  };

  const handlePaymentCheckoutComplete = async () => {
    setPaymentCheckoutUrl(null);
    
    if (pendingRentalData && pendingCabinetData) {
      try {
        // Start the rental session
        await startRentalSession({
          deviceId: pendingRentalData.deviceId,
          locationId: pendingCabinetData.id,
          locationName: pendingCabinetData.address,
          durationHours: pendingRentalData.duration.hours,
          pricePaid: pendingRentalData.duration.priceNgn,
        });
        
        showToast("Payment successful! Rental session started.");
        closeRentalFlow();
        
        // Navigate to rental session screen
        router.push('/(pages)/rental-session');
      } catch (error) {
        console.error('Failed to start rental session:', error);
        showToast("Payment successful but could not start rental session.");
        closeRentalFlow();
      }
    } else {
      showToast(
        "Payment submitted. Your power bank will release once payment is confirmed."
      );
      closeRentalFlow();
    }
  };

  const handleRentalFormContinue = async (formData: RentalFormData) => {
    if (!user?.token) {
      showToast("Please sign in to continue with payment.");
      return;
    }

    // Store rental data for use after payment completion
    setPendingRentalData(formData);
    
    // Find the cabinet data for this device
    const cabinet = stationsList.find(s => s.deviceId === formData.deviceId);
    if (cabinet) {
      setPendingCabinetData({
        id: cabinet.id,
        deviceId: cabinet.deviceId,
        barcode: null,
        address: cabinet.name,
        latitude: cabinet.lat,
        longitude: cabinet.lng,
        operationMode: '',
        availableCount: cabinet.available,
        managerName: '',
        managerPhone: '',
      });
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
      setPaymentCheckoutUrl(rentResult.authorization_url);

      showToast(
        `Payment started. Reference: ${rentResult.reference}. Complete checkout to release your power bank.`
      );
    } catch (error) {
      setIsProcessingPayment(false);
      const message =
        error instanceof RentalApiError
          ? error.message
          : "Could not start payment. Please try again.";
      showToast(message);
    }
  };

  const handleLogout = () => {
    closeDrawer();
    setShowLogoutModal(true);
  };

  const confirmLogout = async () => {
    setShowLogoutModal(false);
    await signOut();
    showToast("You have been logged out");
    setTimeout(() => {
      router.replace("/dashboard");
    }, 1500);
  };

  // Dev-only placeholder: faked a successful scan without a camera or backend.
  // const handleSimulateScan = () => {
  //   handleUnlockSuccess(3);
  // };

  const filteredStations = stationsList.filter((s) =>
    activeFilter === "available" ? s.available > 0 : true
  );

  const handleMapStationPress = (mapStation: {
    id: string;
  }) => {
    const station = stationsList.find((item) => item.id === mapStation.id);
    if (station) {
      showStationCard(station);
    }
  };

  const formatTime = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case 'active':
        return '#00ff88';
      case 'expiring_soon':
        return '#ffaa00';
      case 'expired':
        return '#ff4444';
      default:
        return '#00ff88';
    }
  };

  const getStatusText = (status: string): string => {
    switch (status) {
      case 'active':
        return 'Active';
      case 'expiring_soon':
        return 'Expiring Soon';
      case 'expired':
        return 'Expired';
      default:
        return 'Active';
    }
  };

  // ── Render ───────────────────────────────────────────────────────────────
  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" translucent backgroundColor="transparent" />

      {/* Rental Session Banner */}
      {session && (
        <View style={{ position: 'absolute', top: 60, left: 16, right: 16, zIndex: 1 }}>
   <TouchableOpacity
          style={styles.rentalBanner}
          onPress={() => router.push('/(pages)/rental-session')}
          activeOpacity={0.8}
        >
          <View style={styles.rentalBannerContent}>
            <View style={styles.rentalBannerLeft}>
              <View style={[styles.rentalStatusDot, { backgroundColor: getStatusColor(session.status) }]} />
              <View>
                <Text style={styles.rentalStatusText}>{getStatusText(session.status)}</Text>
                <Text style={styles.rentalLocationText}>{session.locationName}</Text>
              </View>
            </View>
            <View style={styles.rentalBannerRight}>
              <Text style={styles.rentalTimeText}>{formatTime(remainingTime)}</Text>
              <Ionicons name="chevron-forward" size={20} color="#00ff88" />
            </View>
          </View>
        </TouchableOpacity>
        </View>
     
      )}

      {user?.role !== "manager-street" ? (
        <>
          <DashboardMap
            ref={mapRef}
            stations={filteredStations}
            mapRegion={mapRegion}
            onStationPress={handleMapStationPress}
          />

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
      </>
      ) : (
        <ManagerStreetDashboard />
      )}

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
                      onPress={user ? handleLogout : () => router.push("/signin-email")}
                    >
                      <View style={styles.drawerItemLeft}>
                        <Ionicons
                          name={user ? "log-out-outline" : "log-in-outline"}
                          size={22}
                          color={user ? "#ff6b6b" : "#00ff88"}
                        />
                        <Text style={[
                          styles.drawerItemText,
                          user ? styles.logoutText : styles.loginText
                        ]}>
                          {user ? "Logout" : "Login"}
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
                          if (item.label === "Rent History") {
                            setTimeout(() => router.push("/rental-history"), 300);
                          } else {
                            setTimeout(() => router.push("/accountopening"), 300);
                          }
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

      <PaymentCheckoutModal
        visible={Boolean(paymentCheckoutUrl)}
        url={paymentCheckoutUrl ?? ""}
        onClose={closePaymentCheckout}
        onComplete={handlePaymentCheckoutComplete}
      />

      {/* Logout Confirmation Modal */}
      <Modal
        visible={showLogoutModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowLogoutModal(false)}
      >
        <View style={styles.logoutModalOverlay}>
          <View style={styles.logoutModalContent}>
            <View style={styles.logoutModalIcon}>
              <Ionicons name="log-out-outline" size={32} color="#ff4444" />
            </View>
            <Text style={styles.logoutModalTitle}>Log Out</Text>
            <Text style={styles.logoutModalMessage}>
              Are you sure you want to log out?
            </Text>
            <View style={styles.logoutModalButtons}>
              <TouchableOpacity
                style={styles.logoutModalCancelButton}
                onPress={() => setShowLogoutModal(false)}
                activeOpacity={0.8}
              >
                <Text style={styles.logoutModalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.logoutModalConfirmButton}
                onPress={confirmLogout}
                activeOpacity={0.8}
              >
                <Text style={styles.logoutModalConfirmText}>Log Out</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}



const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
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
  loginText: {
    color: "#00ff88"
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
    overflow: "hidden",
    zIndex:10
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
  },
  rentalBanner: {
    backgroundColor: "rgba(0, 255, 136, 0.08)",
    borderWidth: 1,
    borderColor: "rgba(0, 255, 136, 0.2)",
    marginHorizontal: 16,
    marginTop: 60,
    marginBottom: 8,
    borderRadius: 12,
    overflow: "hidden",
    shadowColor: "#00ff88",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3
  },
  rentalBannerContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 12
  },
  rentalBannerLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1
  },
  rentalStatusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 12
  },
  rentalStatusText: {
    color: "#ffffff",
    fontSize: 14,
    fontFamily: "Geist Bold",
    fontWeight: "700",
    marginBottom: 2
  },
  rentalLocationText: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 12,
    fontFamily: "Geist"
  },
  rentalBannerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8
  },
  rentalTimeText: {
    color: "#00ff88",
    fontSize: 20,
    fontFamily: "Geist Bold",
    fontWeight: "700",
    letterSpacing: 1
  },
  logoutModalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24
  },
  logoutModalContent: {
    backgroundColor: "#0a0a0a",
    borderRadius: 20,
    padding: 24,
    width: "100%",
    maxWidth: 340,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)"
  },
  logoutModalIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "rgba(255, 68, 68, 0.1)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    alignSelf: "center"
  },
  logoutModalTitle: {
    color: "#ffffff",
    fontSize: 22,
    fontFamily: "Geist Bold",
    fontWeight: "700",
    textAlign: "center",
    marginBottom: 12
  },
  logoutModalMessage: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 15,
    fontFamily: "Geist",
    textAlign: "center",
    lineHeight: 22,
    marginBottom: 24
  },
  logoutModalButtons: {
    flexDirection: "row",
    gap: 12
  },
  logoutModalCancelButton: {
    flex: 1,
    backgroundColor: "rgba(255, 255, 255, 0.05)",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)"
  },
  logoutModalCancelText: {
    color: "#ffffff",
    fontSize: 15,
    fontFamily: "Geist Medium",
    fontWeight: "500"
  },
  logoutModalConfirmButton: {
    flex: 1,
    backgroundColor: "#ff4444",
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: "center"
  },
  logoutModalConfirmText: {
    color: "#ffffff",
    fontSize: 15,
    fontFamily: "Geist Bold",
    fontWeight: "700"
  }
});
