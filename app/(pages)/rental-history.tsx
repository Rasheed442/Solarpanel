import { useAuth } from "@/contexts/auth-context";
import { Ionicons } from "@expo/vector-icons";
import { Stack, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

interface Cabinet {
  address: string;
  deviceId: string;
}

interface Rental {
  id: string;
  userId: string;
  powerbankId: string;
  startTime: string;
  endTime: string | null;
  expectedReturnTime: string;
  hours: number;
  status: "completed" | "active" | "cancelled";
  batteryLevel: number | null;
  createdAt: string;
  updatedAt: string;
  cabinetId: string;
  returnCabinetId: string | null;
  cabinet: Cabinet;
  returnCabinet: Cabinet | null;
}

export default function RentalHistoryScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [rentals, setRentals] = useState<Rental[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      router.replace("/accountopening");
      return;
    }

    fetchRentalHistory();
  }, [user]);

  const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_BASE_URL ?? "https://api.samecharge.net";

  const fetchRentalHistory = async () => {
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      if (user?.token) {
        headers["Authorization"] = `Bearer ${user.token}`;
      }

      const response = await fetch(`${API_BASE_URL}/api/customer/my-rentals`, {
        headers,
      });
      const data: Rental[] = await response.json();

      if (!response.ok) {
        throw new Error("Failed to fetch rental history");
      }

      setRentals(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load rental history");
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-NG", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (dateString: string): string => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-NG", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getStatusColor = (status: string): string => {
    switch (status) {
      case "completed":
        return "#00ff88";
      case "active":
        return "#00b4ff";
      case "cancelled":
        return "#ff4444";
      default:
        return "#ffffff";
    }
  };

  const getStatusText = (status: string): string => {
    switch (status) {
      case "completed":
        return "Completed";
      case "active":
        return "Active";
      case "cancelled":
        return "Cancelled";
      default:
        return status;
    }
  };

  const handleBack = () => {
    router.back();
  };

  if (isLoading) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ headerShown: false }} />
        <StatusBar style="light" />
        <SafeAreaView edges={["top"]}>
          <View style={styles.header}>
            <TouchableOpacity onPress={handleBack} style={styles.backButton}>
              <Ionicons name="chevron-back" size={24} color="#00ff88" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Rent History</Text>
            <View style={styles.headerSpacer} />
          </View>
        </SafeAreaView>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#00ff88" />
          <Text style={styles.loadingText}>Loading rental history...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ headerShown: false }} />
      <StatusBar style="light" />

      <View style={styles.header}>
        <SafeAreaView edges={["top"]}>
          <View style={styles.headerContent}>
            <TouchableOpacity onPress={handleBack} style={styles.backButton}>
              <Ionicons name="chevron-back" size={24} color="#00ff88" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Rent History</Text>
            <View style={styles.headerSpacer} />
          </View>
        </SafeAreaView>
      </View>

      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {error ? (
          <View style={styles.errorContainer}>
            <Ionicons name="alert-circle-outline" size={48} color="#ff4444" />
            <Text style={styles.errorText}>{error}</Text>
            <TouchableOpacity style={styles.retryButton} onPress={fetchRentalHistory}>
              <Text style={styles.retryButtonText}>Retry</Text>
            </TouchableOpacity>
          </View>
        ) : rentals.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="time-outline" size={64} color="rgba(255, 255, 255, 0.2)" />
            <Text style={styles.emptyTitle}>No Rental History</Text>
            <Text style={styles.emptySubtitle}>
              You haven't rented any power banks yet
            </Text>
          </View>
        ) : (
          <View style={styles.rentalsList}>
            {rentals.map((rental) => (
              <View key={rental.id} style={styles.rentalCard}>
                <View style={styles.rentalCardHeader}>
                  <View style={styles.rentalStatusBadge}>
                    <View
                      style={[
                        styles.statusDot,
                        { backgroundColor: getStatusColor(rental.status) },
                      ]}
                    />
                    <Text
                      style={[styles.statusText, { color: getStatusColor(rental.status) }]}
                    >
                      {getStatusText(rental.status)}
                    </Text>
                  </View>
                  <Text style={styles.rentalDate}>{formatDate(rental.startTime)}</Text>
                </View>

                <View style={styles.rentalDetails}>
                  <View style={styles.detailRow}>
                    <Ionicons name="location-outline" size={18} color="#00ff88" />
                    <Text style={styles.detailLabel}>Pickup:</Text>
                    <Text style={styles.detailValue}>{rental.cabinet.address}</Text>
                  </View>

                  {rental.returnCabinet && (
                    <View style={styles.detailRow}>
                      <Ionicons name="navigate-outline" size={18} color="#00ff88" />
                      <Text style={styles.detailLabel}>Return:</Text>
                      <Text style={styles.detailValue}>{rental.returnCabinet.address}</Text>
                    </View>
                  )}

                  <View style={styles.detailRow}>
                    <Ionicons name="time-outline" size={18} color="#00ff88" />
                    <Text style={styles.detailLabel}>Duration:</Text>
                    <Text style={styles.detailValue}>{rental.hours} hour{rental.hours > 1 ? "s" : ""}</Text>
                  </View>

                  <View style={styles.detailRow}>
                    <Ionicons name="calendar-outline" size={18} color="#00ff88" />
                    <Text style={styles.detailLabel}>Start Time:</Text>
                    <Text style={styles.detailValue}>{formatTime(rental.startTime)}</Text>
                  </View>

                  {rental.endTime && (
                    <View style={styles.detailRow}>
                      <Ionicons name="hourglass-outline" size={18} color="#00ff88" />
                      <Text style={styles.detailLabel}>End Time:</Text>
                      <Text style={styles.detailValue}>{formatTime(rental.endTime)}</Text>
                    </View>
                  )}

                  <View style={styles.detailRow}>
                    <Ionicons name="pricetag-outline" size={18} color="#00ff88" />
                    <Text style={styles.detailLabel}>Powerbank ID:</Text>
                    <Text style={styles.detailValue}>{rental.powerbankId}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#050505",
  },
  header: {
    backgroundColor: "#050505",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(255, 255, 255, 0.1)",
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    height: 48,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    color: "#00ff88",
    fontSize: 22,
    fontFamily: "Geist Bold",
    fontWeight: "700",
  },
  headerSpacer: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  loadingText: {
    color: "rgba(255, 255, 255, 0.6)",
    fontSize: 16,
    fontFamily: "Geist",
    marginTop: 16,
  },
  errorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    gap: 16,
  },
  errorText: {
    color: "#ff4444",
    fontSize: 16,
    fontFamily: "Geist",
    textAlign: "center",
  },
  retryButton: {
    backgroundColor: "#00ff88",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  retryButtonText: {
    color: "#050505",
    fontSize: 14,
    fontFamily: "Geist Bold",
    fontWeight: "700",
  },
  emptyContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 24,
    gap: 16,
  },
  emptyTitle: {
    color: "#ffffff",
    fontSize: 20,
    fontFamily: "Geist Bold",
    fontWeight: "700",
  },
  emptySubtitle: {
    color: "rgba(255, 255, 255, 0.5)",
    fontSize: 14,
    fontFamily: "Geist",
    textAlign: "center",
  },
  rentalsList: {
    gap: 16,
  },
  rentalCard: {
    backgroundColor: "rgba(255, 255, 255, 0.03)",
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.08)",
    borderRadius: 16,
    padding: 16,
    gap: 16,
  },
  rentalCardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rentalStatusBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 12,
    fontFamily: "Geist Medium",
    fontWeight: "500",
    textTransform: "uppercase",
  },
  rentalDate: {
    color: "rgba(255, 255, 255, 0.5)",
    fontSize: 12,
    fontFamily: "Geist",
  },
  rentalDetails: {
    gap: 12,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  detailLabel: {
    color: "rgba(255, 255, 255, 0.5)",
    fontSize: 13,
    fontFamily: "Geist",
    width: 80,
  },
  detailValue: {
    color: "#ffffff",
    fontSize: 13,
    fontFamily: "Geist Medium",
    fontWeight: "500",
    flex: 1,
  },
});
