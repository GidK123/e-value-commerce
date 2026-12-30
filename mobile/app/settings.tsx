import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { signOut } from 'firebase/auth';
import {
  Alert,
  Pressable,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  Share,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import { auth } from '@/lib/firebase';

const securityItems = [
  ['Account security', 'shield-checkmark'],
  ['Privacy', 'eye-off-outline'],
  ['Permissions', 'key-outline'],
  ['Safety center', 'medical-outline'],
] as const;

const optionGroups = [
  [
    ['Your payment methods', 'card-outline', ''],
    ['Country & region', 'location-outline', 'GH'],
    ['Language', 'language-outline', 'English'],
    ['Currency', 'cash-outline', 'GHS'],
  ],
  [
    ['Notifications', 'notifications-outline', ''],
    ['Accessibility', 'accessibility-outline', ''],
  ],
  [
    ['About this app', 'information-circle-outline', ''],
    ['Legal terms & policies', 'document-text-outline', ''],
    ['Share this app', 'share-social-outline', ''],
  ],
  [
    ['Switch accounts', 'people-outline', ''],
    ['Sign out', 'log-out-outline', ''],
  ],
] as const;

function SettingsContent() {
  const { user } = useAuth();
  const router = useRouter();

  async function clearCachedUserState() {
    await AsyncStorage.multiRemove([
      'e-commerce-cart',
      '@megstep/user',
      '@megstep/cached-user',
    ]);
  }

  async function signOutAndRoute() {
    try {
      await clearCachedUserState();
      await signOut(auth);
      router.replace('/auth');
    } catch (error) {
      Alert.alert(
        'Sign out failed',
        error instanceof Error ? error.message : 'Please try again.',
      );
    }
  }

  function confirmSignOut() {
    Alert.alert(
      'Sign out',
      'Are you sure you want to sign out of your MegStep account?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign out', style: 'destructive', onPress: signOutAndRoute },
      ],
    );
  }

  async function shareApp() {
    const message =
      'MegStep — Trades & Imports. Shop quality products at great prices.';

    try {
      if (Platform.OS === 'web') {
        const url =
          typeof window !== 'undefined' ? window.location.href : undefined;
        const webShare = navigator as Navigator & {
          share?: (data: ShareData) => Promise<void>;
        };

        if (webShare.share) {
          await webShare.share({ title: 'MegStep', text: message, url });
        } else if (typeof navigator.clipboard?.writeText === 'function') {
          await navigator.clipboard.writeText(
            `${message}${url ? `\n${url}` : ''}`,
          );
          Alert.alert('Copied', 'App details copied to your clipboard.');
        } else {
          Alert.alert('Share unavailable', 'Sharing is not supported here.');
        }
      } else {
        await Share.share({
          title: 'MegStep',
          message,
        });
      }
    } catch (error) {
      Alert.alert(
        'Share unavailable',
        error instanceof Error ? error.message : 'Please try again.',
      );
    }
  }

  async function openOption(label: string) {
    if (label === 'About this app') {
      router.push('/about' as Href);
    } else if (label === 'Your payment methods') {
      router.push('/payment-methods' as Href);
    } else if (label === 'Notifications') {
      router.push('/notifications' as Href);
    } else if (label === 'Accessibility') {
      router.push('/accessibility' as Href);
    } else if (label === 'Legal terms & policies') {
      router.push('/legal' as Href);
    } else if (label === 'Share this app') {
      await shareApp();
    } else if (label === 'Switch accounts') {
      await signOutAndRoute();
    } else if (label === 'Sign out') {
      confirmSignOut();
    }
  }

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          style={styles.headerButton}>
          <Ionicons name="chevron-back" size={24} color="#111827" />
        </Pressable>
        <Text style={styles.headerTitle}>Settings</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        <View style={styles.securityCard}>
          <Text style={styles.securityTitle}>Your account is protected</Text>
          <Text style={styles.securitySubtitle}>
            {user?.displayName || 'Customer'} · {user?.email}
          </Text>

          <View style={styles.securityGrid}>
            {securityItems.map(([label, icon]) => (
              <View key={label} style={styles.securityItem}>
                <Ionicons name={icon} size={24} color="#138808" />
                <Text style={styles.securityItemLabel}>{label}</Text>
              </View>
            ))}
          </View>
        </View>

        {optionGroups.map((group, groupIndex) => (
          <View
            key={groupIndex}
            style={[
              styles.optionGroup,
              groupIndex === 0 ? styles.optionGroupFirst : null,
            ]}>
            {group.map(([label, icon, value]) => (
              <Pressable
                key={label}
                onPress={() => openOption(label)}
                style={({ pressed }) => [
                  styles.optionRow,
                  pressed && styles.optionRowPressed,
                ]}>
                <View style={styles.optionLeft}>
                  <Ionicons name={icon} size={21} color="#334155" />
                  <Text style={styles.optionLabel}>{label}</Text>
                </View>
                <View style={styles.optionRight}>
                  {value ? (
                    <Text style={styles.optionValue}>{value}</Text>
                  ) : null}
                  {label === 'About this app' ? (
                    <View style={styles.notificationDot} />
                  ) : null}
                  <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
                </View>
              </Pressable>
            ))}
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F4F4' },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10,
    elevation: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
  },
  headerButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '900',
    color: '#0F172A',
  },
  headerSpacer: { width: 48 },
  scrollContent: { paddingHorizontal: 16, paddingBottom: 32 },
  securityCard: {
    marginTop: 16,
    marginBottom: 8,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    padding: 16,
  },
  securityTitle: { fontSize: 18, fontWeight: '900', color: '#138808' },
  securitySubtitle: { marginTop: 4, fontSize: 13, color: '#64748B' },
  securityGrid: {
    marginTop: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  securityItem: {
    width: '48%',
    height: 96,
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    padding: 12,
  },
  securityItemLabel: {
    marginTop: 10,
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  optionGroup: {
    marginTop: 8,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  optionGroupFirst: { marginTop: 8 },
  optionRow: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
  },
  optionRowPressed: {
    backgroundColor: '#F1F5F9',
  },
  optionLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  optionLabel: {
    marginLeft: 12,
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  optionRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  optionValue: {
    marginRight: 8,
    fontSize: 13,
    color: '#64748B',
  },
  notificationDot: {
    width: 8,
    height: 8,
    marginRight: 8,
    borderRadius: 4,
    backgroundColor: '#FB7701',
  },
});

export default function SettingsScreen() {
  return (
    <ProtectedRoute>
      <SettingsContent />
    </ProtectedRoute>
  );
}
