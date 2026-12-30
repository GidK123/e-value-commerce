import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

type NotificationPrefs = {
  orderUpdates: boolean;
  flashDeals: boolean;
  priceDrops: boolean;
  messages: boolean;
};

const STORAGE_KEY = '@megstep/notification-preferences';
const PUSH_TOKEN_KEY = '@megstep/expo-push-token';

const DEFAULT_PREFS: NotificationPrefs = {
  orderUpdates: true,
  flashDeals: true,
  priceDrops: false,
  messages: true,
};

const options: Array<{
  key: keyof NotificationPrefs;
  title: string;
  description: string;
}> = [
  {
    key: 'orderUpdates',
    title: 'Order Updates',
    description: 'Status changes, shipping, and delivery updates',
  },
  {
    key: 'flashDeals',
    title: 'Flash Deals & Promos',
    description: 'Limited-time deals and special offers',
  },
  {
    key: 'priceDrops',
    title: 'Price Drops',
    description: 'When saved items become cheaper',
  },
  {
    key: 'messages',
    title: 'Messages',
    description: 'Replies and support conversations',
  },
];

function NotificationsContent() {
  const router = useRouter();
  const [preferences, setPreferences] =
    useState<NotificationPrefs>(DEFAULT_PREFS);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      if (stored) {
        try {
          setPreferences({ ...DEFAULT_PREFS, ...JSON.parse(stored) });
        } catch {
          setPreferences(DEFAULT_PREFS);
        }
      }
      setLoading(false);
    });
  }, []);

  async function registerPushToken() {
    if (Platform.OS === 'web') {
      return;
    }
    if (
      Constants.appOwnership === 'expo' ||
      Constants.executionEnvironment === 'storeClient'
    ) {
      Alert.alert(
        'Development build required',
        'Push tokens require an installed development or production build, not Expo Go.',
      );
      return;
    }
    if (!Device.isDevice) {
      Alert.alert('Push unavailable', 'Push notifications require a physical device.');
      return;
    }

    setRegistering(true);
    try {
      const permission = await Notifications.requestPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(
          'Permission needed',
          'Enable notifications in your device settings to receive push updates.',
        );
        return;
      }

      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
          name: 'MegStep updates',
          importance: Notifications.AndroidImportance.DEFAULT,
        });
      }

      const token = await Notifications.getExpoPushTokenAsync({
        projectId:
          Constants.easConfig?.projectId ??
          Constants.expoConfig?.extra?.eas?.projectId,
      });
      await AsyncStorage.setItem(PUSH_TOKEN_KEY, token.data);
    } catch (error) {
      Alert.alert(
        'Push setup failed',
        error instanceof Error ? error.message : 'Please try again.',
      );
    } finally {
      setRegistering(false);
    }
  }

  async function updatePreference(
    key: keyof NotificationPrefs,
    value: boolean,
  ) {
    const next = { ...preferences, [key]: value };
    setPreferences(next);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));

    if (value) {
      await registerPushToken();
    }
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={({ pressed }) => [
            styles.headerButton,
            pressed && styles.pressed,
          ]}>
          <Ionicons name="chevron-back" size={24} color="#111827" />
        </Pressable>
        <Text style={styles.headerTitle}>Notifications</Text>
        <View style={styles.headerSpacer} />
      </View>

      {loading ? (
        <View style={styles.loading}>
          <ActivityIndicator color="#FB7701" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.card}>
            {options.map((option, index) => (
              <View
                key={option.key}
                style={[
                  styles.option,
                  index < options.length - 1 && styles.optionBorder,
                ]}>
                <View style={styles.optionCopy}>
                  <Text style={styles.optionTitle}>{option.title}</Text>
                  <Text style={styles.optionDescription}>
                    {option.description}
                  </Text>
                </View>
                <Switch
                  value={preferences[option.key]}
                  onValueChange={(value) =>
                    updatePreference(option.key, value)
                  }
                  trackColor={{ false: '#CBD5E1', true: '#FD9A66' }}
                  thumbColor={
                    preferences[option.key] ? '#FB7701' : '#F8FAFC'
                  }
                />
              </View>
            ))}
          </View>

          {registering ? (
            <View style={styles.statusRow}>
              <ActivityIndicator size="small" color="#FB7701" />
              <Text style={styles.statusText}>Setting up push notifications...</Text>
            </View>
          ) : (
            <Pressable
              onPress={registerPushToken}
              style={({ pressed }) => [
                styles.permissionButton,
                pressed && styles.permissionButtonPressed,
              ]}>
              <Ionicons name="notifications-outline" size={20} color="#FB7701" />
              <Text style={styles.permissionButtonText}>
                Enable push notifications
              </Text>
            </Pressable>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = {
  screen: { flex: 1, backgroundColor: '#F4F4F4' },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    backgroundColor: '#FFFFFF',
  },
  headerButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { backgroundColor: '#F1F5F9' },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '900',
    color: '#0F172A',
  },
  headerSpacer: { width: 48 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16 },
  card: { borderRadius: 16, backgroundColor: '#FFFFFF', overflow: 'hidden' },
  option: { minHeight: 76, flexDirection: 'row', alignItems: 'center', padding: 16 },
  optionBorder: { borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  optionCopy: { flex: 1, paddingRight: 12 },
  optionTitle: { fontSize: 15, fontWeight: '800', color: '#1E293B' },
  optionDescription: { marginTop: 4, fontSize: 12, lineHeight: 17, color: '#64748B' },
  statusRow: { marginTop: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  statusText: { marginLeft: 8, fontSize: 13, color: '#64748B' },
  permissionButton: {
    height: 52,
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FDBA74',
    borderRadius: 12,
    backgroundColor: '#FFF7F2',
  },
  permissionButtonPressed: { backgroundColor: '#FFEDD5' },
  permissionButtonText: { marginLeft: 8, fontWeight: '800', color: '#C82027' },
} as const;

export default function NotificationsScreen() {
  return (
    <ProtectedRoute>
      <NotificationsContent />
    </ProtectedRoute>
  );
}
