import { useRentalSession } from '@/contexts/rental-session-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function RentalSessionScreen() {
  const { session, remainingTime, isLoading, endRentalSession } = useRentalSession();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !session) {
      // Redirect if no active session
      router.replace('/dashboard');
    }
  }, [session, isLoading, router]);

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

  const handleEndRental = () => {
    Alert.alert(
      'End Rental Session',
      'Are you sure you want to end your rental session? You will need to return your powerbank.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'End Session',
          style: 'destructive',
          onPress: async () => {
            await endRentalSession();
            router.replace('/dashboard');
          },
        },
      ]
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#00ff88" />
          <Text style={styles.loadingText}>Loading rental session...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!session) {
    return null;
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Rental Session</Text>
          <View style={styles.headerSpacer} />
        </View>

        {/* Status Card */}
        <View style={[styles.statusCard, { borderColor: getStatusColor(session.status) }]}>
          <View style={styles.statusIndicator}>
            <View style={[styles.statusDot, { backgroundColor: getStatusColor(session.status) }]} />
            <Text style={[styles.statusText, { color: getStatusColor(session.status) }]}>
              {getStatusText(session.status)}
            </Text>
          </View>
        </View>

        {/* Countdown Timer */}
        <View style={styles.timerCard}>
          <Text style={styles.timerLabel}>Remaining Time</Text>
          <Text style={styles.timerValue}>{formatTime(remainingTime)}</Text>
          <Text style={styles.timerSubtext}>
            {session.status === 'expired' ? 'Session has ended' : 'Time remaining in your rental'}
          </Text>
        </View>

        {/* Rental Details */}
        <View style={styles.detailsCard}>
          <Text style={styles.detailsTitle}>Rental Details</Text>
          
          <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <Ionicons name="location" size={20} color="#00ff88" />
            </View>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Location ID</Text>
              <Text style={styles.detailValue}>{session.deviceId}</Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <Ionicons name="navigate" size={20} color="#00ff88" />
            </View>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Location</Text>
              <Text style={styles.detailValue}>{session.locationName}</Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <Ionicons name="time" size={20} color="#00ff88" />
            </View>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Duration</Text>
              <Text style={styles.detailValue}>{session.durationHours} hour{session.durationHours > 1 ? 's' : ''}</Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <Ionicons name="cash" size={20} color="#00ff88" />
            </View>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Amount Paid</Text>
              <Text style={styles.detailValue}>₦{session.pricePaid.toLocaleString('en-NG')}</Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <Ionicons name="calendar" size={20} color="#00ff88" />
            </View>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Started</Text>
              <Text style={styles.detailValue}>
                {new Date(session.startTime).toLocaleString('en-NG', {
                  hour: '2-digit',
                  minute: '2-digit',
                  day: '2-digit',
                  month: 'short',
                })}
              </Text>
            </View>
          </View>

          <View style={styles.detailRow}>
            <View style={styles.detailIcon}>
              <Ionicons name="hourglass" size={20} color="#00ff88" />
            </View>
            <View style={styles.detailContent}>
              <Text style={styles.detailLabel}>Ends</Text>
              <Text style={styles.detailValue}>
                {new Date(session.endTime).toLocaleString('en-NG', {
                  hour: '2-digit',
                  minute: '2-digit',
                  day: '2-digit',
                  month: 'short',
                })}
              </Text>
            </View>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actionsCard}>
          <TouchableOpacity
            style={[styles.actionButton, styles.primaryButton]}
            onPress={() => router.push('/dashboard')}
          >
            <Ionicons name="map" size={20} color="#050505" />
            <Text style={styles.primaryButtonText}>Find Return Location</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, styles.secondaryButton]}
            onPress={handleEndRental}
          >
            <Ionicons name="close-circle" size={20} color="#ff4444" />
            <Text style={styles.secondaryButtonText}>End Rental Session</Text>
          </TouchableOpacity>
        </View>

        {/* Info Box */}
        <View style={styles.infoBox}>
          <Ionicons name="information-circle" size={20} color="#00ff88" />
          <Text style={styles.infoText}>
            Your rental session timer continues even if you close this app. You'll receive notifications when your session is about to expire.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#050505',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#ffffff',
    fontSize: 16,
    fontFamily: 'Geist',
    marginTop: 16,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
  },
  backButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: '#ffffff',
    fontSize: 24,
    fontFamily: 'Geist Bold',
    fontWeight: '700',
  },
  headerSpacer: {
    width: 40,
  },
  statusCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    padding: 20,
    borderWidth: 2,
    marginBottom: 20,
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 18,
    fontFamily: 'Geist Bold',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  timerCard: {
    backgroundColor: 'rgba(0, 255, 136, 0.1)',
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 136, 0.3)',
  },
  timerLabel: {
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
    fontFamily: 'Geist',
    marginBottom: 12,
  },
  timerValue: {
    color: '#00ff88',
    fontSize: 64,
    fontFamily: 'Geist Bold',
    fontWeight: '700',
    marginBottom: 8,
    letterSpacing: 4,
  },
  timerSubtext: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 14,
    fontFamily: 'Geist',
    textAlign: 'center',
  },
  detailsCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 16,
    padding: 20,
    marginBottom: 24,
  },
  detailsTitle: {
    color: '#ffffff',
    fontSize: 18,
    fontFamily: 'Geist Bold',
    fontWeight: '700',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
  },
  detailIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 255, 136, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  detailContent: {
    flex: 1,
  },
  detailLabel: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 12,
    fontFamily: 'Geist',
    marginBottom: 4,
  },
  detailValue: {
    color: '#ffffff',
    fontSize: 16,
    fontFamily: 'Geist Medium',
    fontWeight: '500',
  },
  actionsCard: {
    gap: 12,
    marginBottom: 24,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 12,
  },
  primaryButton: {
    backgroundColor: '#00ff88',
  },
  primaryButtonText: {
    color: '#050505',
    fontSize: 16,
    fontFamily: 'Geist Bold',
    fontWeight: '700',
  },
  secondaryButton: {
    backgroundColor: 'rgba(255, 68, 68, 0.1)',
    borderWidth: 1,
    borderColor: '#ff4444',
  },
  secondaryButtonText: {
    color: '#ff4444',
    fontSize: 16,
    fontFamily: 'Geist Bold',
    fontWeight: '700',
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0, 255, 136, 0.05)',
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(0, 255, 136, 0.2)',
  },
  infoText: {
    flex: 1,
    color: 'rgba(255, 255, 255, 0.7)',
    fontSize: 14,
    fontFamily: 'Geist',
    lineHeight: 20,
  },
});
