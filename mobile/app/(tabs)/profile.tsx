import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { signOut } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/contexts/AuthContext';
import { auth } from '@/lib/firebase';

const menuItems = [
  ['Your orders', 'receipt-outline', '/(tabs)/orders'],
  ['Messages', 'chatbubble-outline', '/messages'],
  ['Reviews', 'star-outline', '/addresses'],
] as const;

const quickActions = [
  ['History', 'time-outline'],
  ['Play & Earn', 'game-controller-outline'],
  ['Addresses', 'location-outline'],
  ['Following', 'heart-outline'],
] as const;

export default function ProfileScreen() {
  const router = useRouter();
  const { user, loading, role } = useAuth();

  function confirmSignOut() {
    Alert.alert(
      'Sign out',
      'Are you sure you want to sign out of your MegStep account?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign out',
          style: 'destructive',
          onPress: async () => {
            await AsyncStorage.multiRemove([
              'e-commerce-cart',
              '@megstep/user',
              '@megstep/cached-user',
            ]);
            await signOut(auth);
            router.replace('/auth');
          },
        },
      ],
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color="#FB7701" />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView edges={['top']} style={styles.screen}>
        <View style={styles.signedOut}>
          <View style={styles.avatarLarge}>
            <Ionicons name="person" size={38} color="#FB7701" />
          </View>
          <Text style={styles.signedOutTitle}>Welcome</Text>
          <Text style={styles.signedOutText}>
            Sign in to manage your account and orders.
          </Text>
          <Pressable
            onPress={() => router.push('/auth')}
            style={styles.signInButton}>
            <Text style={styles.signInText}>Sign In</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        <View style={styles.profileHeader}>
          <View style={styles.identityRow}>
            <View style={styles.avatar}>
              <Ionicons name="person" size={34} color="#FB7701" />
            </View>
            <View style={styles.identity}>
              <Text numberOfLines={1} style={styles.userName}>
                {user.displayName || 'Customer'}
              </Text>
              <Text numberOfLines={1} style={styles.userEmail}>
                {user.email}
              </Text>
            </View>
            <View style={styles.headerActions}>
              <Pressable
                accessibilityLabel="Support"
                onPress={() => router.push('/messages' as Href)}
                style={styles.iconButton}>
                <Ionicons name="headset-outline" size={21} color="#111827" />
              </Pressable>
              <Pressable
                accessibilityLabel="Settings"
                onPress={() => router.push('/settings')}
                style={styles.iconButton}>
                <Ionicons name="settings-outline" size={21} color="#111827" />
              </Pressable>
              {role === 'admin' ? (
                <Pressable
                  accessibilityLabel="Open Admin Dashboard"
                  onPress={() => router.push('/admin')}
                  style={[styles.iconButton, styles.adminButton]}>
                  <Ionicons name="shield-outline" size={21} color="#FB7701" />
                </Pressable>
              ) : null}
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>GH₵0.00</Text>
              <Text style={styles.statLabel}>Credit balance</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>2</Text>
              <Text style={styles.statLabel}>Coupons & offers</Text>
            </View>
          </View>
        </View>

        <View style={styles.menuCard}>
          {menuItems.map(([label, icon, route]) => (
            <Pressable
              key={label}
              onPress={() => router.push(route as Href)}
              style={styles.menuRow}>
              <View style={styles.menuLeft}>
                <Ionicons name={icon} size={22} color="#334155" />
                <Text style={styles.menuLabel}>{label}</Text>
              </View>
              {label === 'Messages' ? (
                <View style={styles.messageBadge}>
                  <Text style={styles.messageBadgeText}>3</Text>
                </View>
              ) : null}
              <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
            </Pressable>
          ))}
        </View>

        <View style={styles.quickActionsCard}>
          {quickActions.map(([label, icon]) => (
            <Pressable
              key={label}
              onPress={() => {
                if (label === 'Addresses') {
                  router.push('/addresses');
                }
              }}
              style={styles.quickAction}>
              <View style={styles.quickActionIcon}>
                <Ionicons name={icon} size={21} color="#FB7701" />
              </View>
              <Text numberOfLines={1} style={styles.quickActionLabel}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>

        <View style={styles.recommendedCard}>
          <Text style={styles.recommendedTitle}>Recommended for you</Text>
          <View style={styles.productGrid}>
            {Array.from({ length: 4 }).map((_, index) => (
              <View key={index} style={styles.productCard}>
                <View style={styles.productImage}>
                  <Ionicons name="bag-outline" size={42} color="#FB7701" />
                </View>
                <View style={styles.ratingRow}>
                  <Ionicons name="star" size={12} color="#F59E0B" />
                  <Text style={styles.ratingText}>4.8 · 2.5K+ sold</Text>
                </View>
                <View style={styles.priceRow}>
                  <Text style={styles.productPrice}>GH₵43.71</Text>
                  <Pressable
                    accessibilityLabel="Add product to cart"
                    style={styles.addButton}>
                    <Ionicons name="add" size={18} color="#FB7701" />
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        </View>

        <Pressable
          onPress={confirmSignOut}
          style={styles.signOutButton}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F4F4' },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F4F4F4',
  },
  signedOut: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  avatarLarge: {
    width: 80,
    height: 80,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 40,
    backgroundColor: '#FFF5EE',
  },
  signedOutTitle: {
    marginTop: 20,
    fontSize: 20,
    fontWeight: '900',
    color: '#0F172A',
  },
  signedOutText: {
    marginTop: 8,
    textAlign: 'center',
    fontSize: 14,
    color: '#64748B',
  },
  signInButton: {
    height: 48,
    marginTop: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#C82027',
    paddingHorizontal: 32,
  },
  signInText: { color: '#FFFFFF', fontWeight: '800' },
  scrollContent: { paddingBottom: 100 },
  profileHeader: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 16,
  },
  identityRow: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 32,
    backgroundColor: '#FFF5EE',
  },
  identity: { flex: 1, marginHorizontal: 12 },
  userName: { fontSize: 19, fontWeight: '900', color: '#0F172A' },
  userEmail: { marginTop: 4, fontSize: 12, color: '#64748B' },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10,
  },
  iconButton: {
    width: 48,
    height: 48,
    marginLeft: 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 24,
  },
  adminButton: {
    borderColor: '#FB7701',
    backgroundColor: '#FFF5EE',
  },
  statsRow: {
    height: 72,
    marginTop: 16,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: '#FFF5EE',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statDivider: { width: 1, height: 36, backgroundColor: '#CBD5E1' },
  statValue: { fontSize: 17, fontWeight: '900', color: '#0F172A' },
  statLabel: { marginTop: 4, fontSize: 12, color: '#64748B' },
  menuCard: {
    marginTop: 12,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
  },
  menuRow: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    paddingHorizontal: 16,
  },
  menuLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuLabel: {
    marginLeft: 12,
    fontSize: 14,
    fontWeight: '700',
    color: '#1E293B',
  },
  messageBadge: {
    minWidth: 24,
    height: 24,
    marginRight: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#C82027',
    paddingHorizontal: 6,
  },
  messageBadgeText: { color: '#FFFFFF', fontSize: 10, fontWeight: '800' },
  quickActionsCard: {
    height: 92,
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  quickAction: {
    flex: 1,
    height: 72,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickActionIcon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    backgroundColor: '#FFF5EE',
  },
  quickActionLabel: {
    marginTop: 4,
    fontSize: 10,
    fontWeight: '700',
    color: '#334155',
  },
  recommendedCard: {
    marginTop: 12,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    padding: 12,
  },
  recommendedTitle: {
    marginBottom: 12,
    fontSize: 16,
    fontWeight: '900',
    color: '#0F172A',
  },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  productCard: {
    width: '48%',
    marginBottom: 12,
    marginHorizontal: '1%',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    padding: 8,
  },
  productImage: {
    height: 128,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: '#FFF7F2',
  },
  ratingRow: {
    height: 28,
    flexDirection: 'row',
    alignItems: 'center',
  },
  ratingText: { marginLeft: 4, fontSize: 10, color: '#64748B' },
  priceRow: {
    height: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  productPrice: { fontSize: 14, fontWeight: '900', color: '#C82027' },
  addButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FB7701',
    borderRadius: 24,
    backgroundColor: '#FFF1E6',
  },
  signOutButton: {
    height: 48,
    marginHorizontal: 16,
    marginTop: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  signOutText: { fontWeight: '800', color: '#C82027' },
});
