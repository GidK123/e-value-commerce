import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useCartStore } from '@/store/cartStore';

const options = [
  ['Card', 'Visa, Mastercard and other debit or credit cards', 'card-outline'],
  ['Mobile Money', 'MTN MoMo, Telecel Cash and AirtelTigo Money', 'phone-portrait-outline'],
  ['Bank Transfer', 'Pay directly from your bank account', 'business-outline'],
] as const;

function PaymentMethodsContent() {
  const router = useRouter();
  const hasSelectedItems = useCartStore((state) =>
    state.items.some((item) => item.selected),
  );

  function continueToPayment() {
    router.push(hasSelectedItems ? '/checkout' : '/(tabs)/cart');
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.headerButton}>
          <Ionicons name="chevron-back" size={24} color="#111827" />
        </Pressable>
        <Text style={styles.headerTitle}>Payment methods</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        <View style={styles.trustCard}>
          <View style={styles.trustHeadingRow}>
            <Ionicons name="shield-checkmark" size={24} color="#138808" />
            <Text style={styles.trustHeading}>Secured by Paystack</Text>
          </View>
          <Text style={styles.trustText}>
            Choose Card, Mobile Money or Bank Transfer when Paystack opens.
          </Text>
        </View>

        {options.map(([title, subtitle, icon]) => (
          <Pressable
            key={title}
            onPress={continueToPayment}
            style={styles.optionCard}>
            <View style={styles.optionIcon}>
              <Ionicons name={icon} size={24} color="#FB7701" />
            </View>
            <View style={styles.optionText}>
              <Text style={styles.optionTitle}>{title}</Text>
              <Text style={styles.optionSubtitle}>{subtitle}</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
          </Pressable>
        ))}
      </ScrollView>

      <View style={styles.footer}>
        <Pressable onPress={continueToPayment} style={styles.bottomButton}>
          <Text style={styles.bottomButtonText}>
            {hasSelectedItems ? 'Continue to Paystack' : 'Go to Cart'}
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F4F4' },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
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
  scrollContent: { padding: 16, paddingBottom: 100 },
  trustCard: {
    minHeight: 96,
    justifyContent: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#DCEEDF',
    backgroundColor: '#F0FAF0',
    padding: 16,
  },
  trustHeadingRow: { flexDirection: 'row', alignItems: 'center' },
  trustHeading: {
    marginLeft: 8,
    fontSize: 15,
    fontWeight: '900',
    color: '#0F172A',
  },
  trustText: {
    marginTop: 8,
    fontSize: 13,
    lineHeight: 20,
    color: '#64748B',
  },
  optionCard: {
    height: 68,
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
  },
  optionIcon: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#FB7701',
    backgroundColor: '#FFF5EE',
  },
  optionText: { flex: 1, marginHorizontal: 12 },
  optionTitle: { fontSize: 15, fontWeight: '900', color: '#0F172A' },
  optionSubtitle: { marginTop: 3, fontSize: 12, color: '#64748B' },
  footer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 82,
    justifyContent: 'center',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
  },
  bottomButton: {
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 25,
    backgroundColor: '#FB7701',
  },
  bottomButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
});

export default function PaymentMethodsScreen() {
  return (
    <ProtectedRoute>
      <PaymentMethodsContent />
    </ProtectedRoute>
  );
}
