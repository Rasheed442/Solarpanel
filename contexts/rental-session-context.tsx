import * as Notifications from 'expo-notifications';
import * as AsyncStorage from 'expo-secure-store';
import React, {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useRef,
    useState,
} from 'react';
import { Platform } from 'react-native';

const RENTAL_SESSION_KEY = 'same_charge_rental_session';

export type RentalSessionStatus = 'active' | 'expiring_soon' | 'expired';

export type RentalSession = {
  id: string;
  deviceId: string;
  locationId: string;
  locationName: string;
  startTime: number; // timestamp
  endTime: number; // timestamp
  durationHours: number;
  pricePaid: number;
  status: RentalSessionStatus;
};

type RentalSessionContextValue = {
  session: RentalSession | null;
  remainingTime: number; // in seconds
  isLoading: boolean;
  startRentalSession: (session: Omit<RentalSession, 'id' | 'startTime' | 'endTime' | 'status'>) => Promise<void>;
  endRentalSession: () => Promise<void>;
  refreshSession: () => Promise<void>;
};

const RentalSessionContext = createContext<RentalSessionContextValue | null>(null);

async function persistSession(session: RentalSession | null) {
  if (!session) {
    await AsyncStorage.deleteItemAsync(RENTAL_SESSION_KEY);
    return;
  }
  await AsyncStorage.setItemAsync(RENTAL_SESSION_KEY, JSON.stringify(session));
}

async function readStoredSession(): Promise<RentalSession | null> {
  const raw = await AsyncStorage.getItemAsync(RENTAL_SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as RentalSession;
  } catch {
    return null;
  }
}

function calculateStatus(endTime: number): RentalSessionStatus {
  const now = Date.now();
  const remaining = endTime - now;
  
  if (remaining <= 0) return 'expired';
  if (remaining <= 15 * 60 * 1000) return 'expiring_soon'; // 15 minutes
  return 'active';
}

// Configure notifications
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

async function scheduleNotification(title: string, body: string, trigger: Notifications.NotificationTriggerInput) {
  await Notifications.scheduleNotificationAsync({
    content: {
      title,
      body,
      sound: true,
      priority: Notifications.AndroidNotificationPriority.HIGH,
    },
    trigger,
  });
}

async function requestNotificationPermissions() {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('rental-reminders', {
        name: 'Rental Reminders',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#00ff88',
      });
    }

    const existingStatus = await Notifications.getPermissionsAsync();
    // Check both possible property names based on expo-notifications version
    const isGranted = (existingStatus as any).status === 'granted' || (existingStatus as any).granted === true;
    
    if (isGranted) {
      return true;
    }
    
    const requestedStatus = await Notifications.requestPermissionsAsync();
    const newIsGranted = (requestedStatus as any).status === 'granted' || (requestedStatus as any).granted === true;
    return newIsGranted;
  } catch (error) {
    console.warn('Failed to request notification permissions:', error);
    return false;
  }
}

async function scheduleRentalNotifications(endTime: number) {
  const hasPermission = await requestNotificationPermissions();
  if (!hasPermission) return;

  const now = Date.now();
  const remaining = endTime - now;

  // Cancel any existing notifications
  await Notifications.cancelAllScheduledNotificationsAsync();

  // Schedule 15 minute warning
  if (remaining > 15 * 60 * 1000) {
    await scheduleNotification(
      'Rental Expiring Soon',
      'Your rental session will expire in 15 minutes.',
      { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: (remaining - 15 * 60 * 1000) / 1000 }
    );
  }

  // Schedule 5 minute warning
  if (remaining > 5 * 60 * 1000) {
    await scheduleNotification(
      'Rental Expiring Soon',
      'Your rental session will expire in 5 minutes.',
      { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: (remaining - 5 * 60 * 1000) / 1000 }
    );
  }

  // Schedule 1 minute warning
  if (remaining > 60 * 1000) {
    await scheduleNotification(
      'Rental Expiring Soon',
      'Your rental session will expire in 1 minute.',
      { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: (remaining - 60 * 1000) / 1000 }
    );
  }

  // Schedule expiration notification
  await scheduleNotification(
    'Rental Session Ended',
    'Your rental session has expired. Please return your powerbank.',
    { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: remaining / 1000 }
  );
}

export function RentalSessionProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<RentalSession | null>(null);
  const [remainingTime, setRemainingTime] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    readStoredSession()
      .then((storedSession) => {
        if (storedSession) {
          const updatedStatus = calculateStatus(storedSession.endTime);
          const updatedSession = { ...storedSession, status: updatedStatus };
          
          // If expired, clear the session
          if (updatedStatus === 'expired') {
            persistSession(null);
            setSession(null);
            setRemainingTime(0);
          } else {
            setSession(updatedSession);
            scheduleRentalNotifications(updatedSession.endTime);
          }
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  useEffect(() => {
    if (!session) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setRemainingTime(0);
      return;
    }

    // Update remaining time every second
    timerRef.current = setInterval(() => {
      const now = Date.now();
      const remaining = Math.max(0, session.endTime - now);
      setRemainingTime(Math.floor(remaining / 1000));

      // Update status based on remaining time
      const newStatus = calculateStatus(session.endTime);
      if (newStatus !== session.status) {
        const updatedSession = { ...session, status: newStatus };
        setSession(updatedSession);
        persistSession(newStatus === 'expired' ? null : updatedSession);
        
        if (newStatus === 'expired') {
          Notifications.cancelAllScheduledNotificationsAsync();
        }
      }
    }, 1000);

    // Initial calculation
    const now = Date.now();
    setRemainingTime(Math.max(0, Math.floor((session.endTime - now) / 1000)));

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [session]);

  const startRentalSession = useCallback(async (sessionData: Omit<RentalSession, 'id' | 'startTime' | 'endTime' | 'status'>) => {
    const now = Date.now();
    const endTime = now + sessionData.durationHours * 60 * 60 * 1000;
    
    const newSession: RentalSession = {
      ...sessionData,
      id: `rental_${now}`,
      startTime: now,
      endTime,
      status: 'active',
    };

    await persistSession(newSession);
    setSession(newSession);
    await scheduleRentalNotifications(endTime);
  }, []);

  const endRentalSession = useCallback(async () => {
    await persistSession(null);
    setSession(null);
    await Notifications.cancelAllScheduledNotificationsAsync();
  }, []);

  const refreshSession = useCallback(async () => {
    const storedSession = await readStoredSession();
    if (storedSession) {
      const updatedStatus = calculateStatus(storedSession.endTime);
      const updatedSession = { ...storedSession, status: updatedStatus };
      
      if (updatedStatus === 'expired') {
        await persistSession(null);
        setSession(null);
        setRemainingTime(0);
      } else {
        setSession(updatedSession);
      }
    } else {
      setSession(null);
      setRemainingTime(0);
    }
  }, []);

  const value: RentalSessionContextValue = {
    session,
    remainingTime,
    isLoading,
    startRentalSession,
    endRentalSession,
    refreshSession,
  };

  return (
    <RentalSessionContext.Provider value={value}>
      {children}
    </RentalSessionContext.Provider>
  );
}

export function useRentalSession() {
  const context = useContext(RentalSessionContext);
  if (!context) {
    throw new Error('useRentalSession must be used within RentalSessionProvider');
  }
  return context;
}
