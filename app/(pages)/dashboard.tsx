import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef, useState } from "react";
import {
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
  id: number;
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

const initialStations: Station[] = [
  {
    id: 1,
    name: "Tian'an Kaifulai Shopping Center",
    distance: "120m • 2 min walk",
    available: 7,
    total: 10,
    price: "$1.50/hr",
    x: 480,
    y: 420,
    lat: 39.9002,
    lng: 116.397
  },
  {
    id: 2,
    name: "Quanjude Restaurant",
    distance: "250m • 4 min walk",
    available: 3,
    total: 10,
    price: "$1.50/hr",
    x: 720,
    y: 320,
    lat: 39.9015,
    lng: 116.401
  },
  {
    id: 3,
    name: "Zhengyang Bridge Station",
    distance: "380m • 6 min walk",
    available: 9,
    total: 10,
    price: "$1.20/hr",
    x: 420,
    y: 750,
    lat: 39.897,
    lng: 116.3955
  },
  {
    id: 4,
    name: "Miniso Qianmen St Branch",
    distance: "510m • 8 min walk",
    available: 0,
    total: 10,
    price: "$1.50/hr",
    x: 280,
    y: 840,
    lat: 39.8955,
    lng: 116.392
  },
  {
    id: 5,
    name: "Xindalu Station",
    distance: "620m • 10 min walk",
    available: 5,
    total: 10,
    price: "$1.50/hr",
    x: 520,
    y: 180,
    lat: 39.903,
    lng: 116.3985
  }
];

const AnimatedTouchableOpacity =
  Animated.createAnimatedComponent(TouchableOpacity);

export default function DashboardScreen() {
  const router = useRouter();
  const mapRef = useRef<any>(null);

  // ── State ────────────────────────────────────────────────────────────────
  const [stationsList, setStationsList] = useState<Station[]>(initialStations);
  const [selectedStation, setSelectedStation] = useState<Station | null>(null);
  const [activeFilter, setActiveFilter] = useState<"all" | "available">("all");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isScanningSuccess, setIsScanningSuccess] = useState(false);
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

  // ── GPS recenter ─────────────────────────────────────────────────────────
  const handleGPSRecenter = () => {
    if (Platform.OS === "web") {
      const { width, height } = Dimensions.get("window");
      Animated.spring(pan, {
        toValue: { x: width / 2 - 600, y: height / 2 - 600 },
        useNativeDriver: false
      }).start();
    } else {
      mapRef.current?.animateToRegion(
        {
          latitude: 39.8995,
          longitude: 116.3975,
          latitudeDelta: 0.015,
          longitudeDelta: 0.015
        },
        1000
      );
    }
    showToast("Centered map to current location");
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
  const handleOpenScanner = () => {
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

  const handleSimulateScan = () => {
    setIsScanningSuccess(true);
    const targetId = selectedStation ? selectedStation.id : 1;
    setStationsList((prev) =>
      prev.map((s) => {
        if (s.id === targetId && s.available > 0) {
          const updated = { ...s, available: s.available - 1 };
          if (selectedStation?.id === s.id) setSelectedStation(updated);
          return updated;
        }
        return s;
      })
    );
    setTimeout(() => {
      setIsScannerOpen(false);
      setIsScanningSuccess(false);
      showToast("Scan successful! Unlocked power bank in slot #3.");
    }, 2200);
  };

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
                  backgroundColor: station.available > 0 ? "#10B981" : "#EF4444"
                }
              ]}
              activeOpacity={0.8}
              onPress={() => showStationCard(station)}
            >
              <MaterialCommunityIcons name="qrcode" size={20} color="#fff" />
            </TouchableOpacity>
          ))}
        </Animated.View>
      );
    }

    return (
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFillObject}
        initialRegion={{
          latitude: 39.8995,
          longitude: 116.3975,
          latitudeDelta: 0.015,
          longitudeDelta: 0.015
        }}
        showsUserLocation={false}
      >
        <Marker
          coordinate={{ latitude: 39.8995, longitude: 116.3975 }}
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
                  backgroundColor: station.available > 0 ? "#10B981" : "#EF4444"
                }
              ]}
            >
              <MaterialCommunityIcons name="qrcode" size={16} color="#fff" />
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

      {/* ── Floating controls ── */}
      <View style={styles.controlsOverlay} pointerEvents="box-none">
        {!isDrawerOpen && (
          <TouchableOpacity style={styles.menuBtn} onPress={openDrawer}>
            <Ionicons name="menu" size={24} color="black" />
          </TouchableOpacity>
        )}

        {!isDrawerOpen && (
          <>
            <TouchableOpacity style={styles.searchBtn}>
              <Ionicons name="search" size={22} color="black" />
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
                  color={activeFilter === "available" ? "#fff" : "black"}
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.roundBtn}
                onPress={handleGPSRecenter}
              >
                <Ionicons name="locate" size={20} color="black" />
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
                    <Ionicons name="close" size={20} color="#6B7280" />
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
                        color="#10B981"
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
                              ? "#10B981"
                              : selectedStation.available > 0
                                ? "#F59E0B"
                                : "#EF4444"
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
                          color="#10B981"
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
                          color="#10B981"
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
                          color="#10B981"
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
                          color="#10B981"
                        />
                        <Text style={styles.drawerItemText}>Help & Legal</Text>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color="#9CA3AF"
                      />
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
                        color="#10B981"
                      />
                      <Text style={styles.languageText}>
                        {selectedLanguage}
                      </Text>
                      <Ionicons name="chevron-down" size={14} color="black" />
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
                      <Ionicons name="chevron-back" size={22} color="#1F2937" />
                    </TouchableOpacity>
                    <Text className="font-medium text-2xl">Account</Text>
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
                              color="#10B981"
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
                        color="#10B981"
                      />
                      <Text style={styles.languageText}>
                        {selectedLanguage}
                      </Text>
                      <Ionicons name="chevron-down" size={14} color="black" />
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
        onRequestClose={() => setIsScannerOpen(false)}
      >
        <View style={styles.scannerModalOverlay}>
          <SafeAreaView style={styles.scannerSafeArea}>
            <View style={styles.scannerHeader}>
              <TouchableOpacity
                style={styles.scannerCloseBtn}
                onPress={() => setIsScannerOpen(false)}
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
                <TouchableOpacity
                  style={styles.simulateScanBtn}
                  activeOpacity={0.8}
                  onPress={handleSimulateScan}
                >
                  <Text style={styles.simulateScanText}>
                    Simulate Successful QR Scan
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.successScanContainer}>
                <View style={styles.successCheckCircle}>
                  <Ionicons name="checkmark-sharp" size={60} color="#10B981" />
                </View>
                <Text style={styles.successMainTitle}>Rental Confirmed!</Text>
                <Text style={styles.successSubtext}>
                  Please retrieve your power bank from slot #3 at the station
                </Text>
              </View>
            )}
          </SafeAreaView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F4F3F0" },
  mapContainer: { width: MAP_SIZE, height: MAP_SIZE, position: "absolute" },
  mapBase: { ...StyleSheet.absoluteFillObject, backgroundColor: "#F4F3F0" },
  park: { position: "absolute", backgroundColor: "#E2F0D9", borderRadius: 12 },
  water: { position: "absolute", backgroundColor: "#D2E5FC", borderRadius: 8 },
  building: {
    position: "absolute",
    backgroundColor: "#EAE9E6",
    borderWidth: 1,
    borderColor: "#E0DFDC",
    borderRadius: 6
  },
  road: {
    position: "absolute",
    backgroundColor: "#FFFFFF",
    borderColor: "#E5E7EB",
    borderWidth: 1
  },
  roadName: {
    position: "absolute",
    fontSize: 9,
    fontFamily: "Geist Medium",
    color: "#9CA3AF",
    textTransform: "uppercase"
  },
  landmarkLabel: {
    position: "absolute",
    fontSize: 10,
    fontFamily: "Geist-Bold",
    fontWeight: "bold",
    color: "#6B7280",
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
    backgroundColor: "rgba(33,150,243,0.35)"
  },
  userDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#2196F3",
    borderWidth: 2,
    borderColor: "#fff",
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
    borderColor: "#fff",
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
    borderColor: "#fff",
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
    backgroundColor: "#fff",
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
    backgroundColor: "#fff",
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
    backgroundColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
    marginVertical: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    elevation: 4
  },
  roundBtnActive: { backgroundColor: "#10B981" },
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
    backgroundColor: "rgba(16,185,129,0.45)"
  },
  rentBtnInner: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "#10B981",
    justifyContent: "center",
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 5
  },
  rentText: {
    color: "#fff",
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
    backgroundColor: "#fff",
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
    color: "#1F2937"
  },
  stationDistance: {
    fontSize: 13,
    fontFamily: "Geist",
    color: "#6B7280",
    marginTop: 2
  },
  closeCardBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center"
  },
  cardDivider: { height: 1, backgroundColor: "#E5E7EB", marginVertical: 12 },
  cardInfoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginVertical: 4
  },
  cardInfoCol: { flex: 1 },
  infoLabel: {
    fontSize: 11,
    fontFamily: "Geist Medium",
    color: "#9CA3AF",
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
    color: "#1F2937",
    marginLeft: 6
  },
  powerBankTotal: { fontSize: 14, fontFamily: "Geist", color: "#9CA3AF" },
  priceText: {
    fontSize: 20,
    fontFamily: "Geist Bold",
    fontWeight: "700",
    color: "#10B981",
    marginTop: 6
  },
  progressContainer: { marginTop: 14, marginBottom: 8 },
  progressBarBg: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "#E5E7EB",
    overflow: "hidden"
  },
  progressBarFill: { height: "100%", borderRadius: 3 },
  portsRow: { flexDirection: "row", marginTop: 12 },
  portPill: {
    backgroundColor: "#F3F4F6",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginRight: 8
  },
  portText: { fontSize: 11, fontFamily: "Geist Medium", color: "#4B5563" },
  drawerBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.4)"
  },
  // ── Squared drawer — no border radius ──
  drawerMenuContainer: {
    position: "absolute",
    top: 0,
    left: 0,
    bottom: 0,
    width: 290,
    backgroundColor: "#fff",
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
    color: "black",
    marginBottom: 40
  },
  drawerList: { flex: 1 },
  drawerItem: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 18
  },
  drawerItemBorder: { borderBottomWidth: 1, borderBottomColor: "#F3F4F6" },
  drawerItemLeft: { flexDirection: "row", alignItems: "center" },
  drawerItemText: {
    fontSize: 16,
    fontFamily: "Geist Medium",
    color: "#1F2937",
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
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12
  },
  accountPanelTitle: {
    fontSize: 20,
    fontFamily: "Geist Bold",
    fontWeight: "200",
    color: "#1F2937"
  },
  drawerSubIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#F0FDF9",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 4
  },
  drawerFooter: { paddingTop: 16 },
  languageSelector: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#F9FAFB",
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 24,
    alignSelf: "flex-start",
    borderWidth: 1,
    borderColor: "#E5E7EB"
  },
  languageText: {
    fontSize: 14,
    fontFamily: "Geist Medium",
    color: "#1F2937",
    marginHorizontal: 8
  },
  // ── Language sheet ──
  langSheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "#fff",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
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
    backgroundColor: "#E5E7EB",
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
  langHeaderTitle: { fontSize: 28, fontWeight: "bold", color: "#10B981" },
  langCloseBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center"
  },
  langList: { paddingHorizontal: 16 },
  langItem: {
    backgroundColor: "#E8F8F1",
    borderRadius: 14,
    paddingVertical: 18,
    paddingHorizontal: 20,
    marginBottom: 10
  },
  langItemSelected: { backgroundColor: "#10B981" },
  langItemText: { fontSize: 17, color: "#6B7280" },
  langItemTextSelected: { color: "#fff", fontWeight: "600" },
  toastBox: {
    position: "absolute",
    left: 16,
    right: 16,
    backgroundColor: "#1F2937",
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
    paddingVertical: 12
  },
  scannerCloseBtn: { padding: 8 },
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
    color: "#E5E7EB",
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
    alignItems: "center"
  },
  cornerBracket: {
    position: "absolute",
    width: 24,
    height: 24,
    borderColor: "#10B981"
  },
  scanLaserLine: {
    width: "90%",
    height: 3,
    backgroundColor: "#10B981",
    position: "absolute",
    top: 15,
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4
  },
  simulateScanBtn: {
    backgroundColor: "#10B981",
    borderRadius: 28,
    paddingVertical: 14,
    paddingHorizontal: 28,
    marginTop: 64,
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4
  },
  simulateScanText: {
    color: "#fff",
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
    backgroundColor: "rgba(16,185,129,0.15)",
    borderWidth: 4,
    borderColor: "#10B981",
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
    color: "#9CA3AF",
    fontSize: 14,
    fontFamily: "Geist",
    textAlign: "center",
    lineHeight: 20
  }
});
