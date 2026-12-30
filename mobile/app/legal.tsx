import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

type Policy = 'Terms of Service' | 'Privacy Policy' | 'Return/Refund Policy';

const drafts: Record<Policy, string[]> = {
  'Terms of Service': [
    'MegStep provides an app for browsing, purchasing, and tracking products.',
    'By using the app, you agree to provide accurate account and delivery information, use the service lawfully, and review an order before payment.',
    'This is a static in-app draft for review. Replace it with approved legal terms before public release.',
  ],
  'Privacy Policy': [
    'MegStep may process account details, order information, delivery addresses, and notification preferences to operate and improve the service.',
    'Firebase and payment providers may receive information necessary to provide authentication, orders, and payments.',
    'This is a static in-app draft for review. Replace it with your approved privacy notice before public release.',
  ],
  'Return/Refund Policy': [
    'Returns and refunds are handled according to order condition, delivery status, and the reason for the request.',
    'Contact support with your order number and relevant details before returning an item.',
    'This is a static in-app draft for review. Replace it with the store’s approved return and refund rules before public release.',
  ],
};

function LegalContent() {
  const router = useRouter();
  const policies: Policy[] = [
    'Terms of Service',
    'Privacy Policy',
    'Return/Refund Policy',
  ];
  const [selected, setSelected] = useState<Policy>('Terms of Service');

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
        <Text style={styles.headerTitle}>Legal terms & policies</Text>
        <View style={styles.headerSpacer} />
      </View>

      <View style={styles.tabs}>
        {policies.map((policy) => (
          <Pressable
            key={policy}
            onPress={() => setSelected(policy)}
            style={({ pressed }) => [
              styles.tab,
              selected === policy && styles.tabSelected,
              pressed && styles.pressed,
            ]}>
            <Text
              numberOfLines={2}
              style={[
                styles.tabText,
                selected === policy && styles.tabTextSelected,
              ]}>
              {policy}
            </Text>
          </Pressable>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text style={styles.policyTitle}>{selected}</Text>
          {drafts[selected].map((paragraph) => (
            <Text key={paragraph} style={styles.paragraph}>
              {paragraph}
            </Text>
          ))}
        </View>
      </ScrollView>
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
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '900',
    color: '#0F172A',
  },
  headerSpacer: { width: 48 },
  pressed: { backgroundColor: '#F1F5F9' },
  tabs: {
    height: 64,
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    backgroundColor: '#FFFFFF',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
    paddingHorizontal: 4,
  },
  tabSelected: { borderBottomColor: '#FB7701' },
  tabText: { textAlign: 'center', fontSize: 11, fontWeight: '700', color: '#64748B' },
  tabTextSelected: { color: '#C82027' },
  content: { padding: 16 },
  card: { borderRadius: 16, backgroundColor: '#FFFFFF', padding: 20 },
  policyTitle: { marginBottom: 12, fontSize: 20, fontWeight: '900', color: '#0F172A' },
  paragraph: { marginTop: 12, fontSize: 14, lineHeight: 22, color: '#475569' },
} as const;

export default function LegalScreen() {
  return (
    <ProtectedRoute>
      <LegalContent />
    </ProtectedRoute>
  );
}
