import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import { auth } from '@/lib/firebase';
import { useCartStore } from '@/store/cartStore';

import type { Address } from '../shared/types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isInitializeResponse(value: unknown): value is {
  authorizationUrl: string;
  reference: string;
} {
  return (
    isRecord(value) &&
    typeof value.authorizationUrl === 'string' &&
    typeof value.reference === 'string'
  );
}

function isVerifyResponse(value: unknown): value is { success: true; orderId: string } {
  return (
    isRecord(value) &&
    value.success === true &&
    typeof value.orderId === 'string'
  );
}

async function readJsonResponse(response: Response): Promise<{ payload: unknown; rawText: string }> {
  const rawText = await response.text();
  console.log(`[payment-api] HTTP ${response.status} ${response.headers.get('content-type') ?? 'unknown'}: ${rawText.slice(0, 1000)}`);
  if (!rawText) {
    return { payload: null, rawText };
  }
  try {
    return { payload: JSON.parse(rawText) as unknown, rawText };
  } catch {
    throw new Error(`Payment server returned a non-JSON response (HTTP ${response.status}).`);
  }
}

function CheckoutContent() {
  const router = useRouter();
  const params = useLocalSearchParams<{ couponCode?: string }>();
  const { user } = useAuth();
  const items = useCartStore((state) => state.items);
  const clearSelectedItems = useCartStore((state) => state.clearSelectedItems);
  const [authorizationUrl, setAuthorizationUrl] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const verificationStarted = useRef(false);
  const [address, setAddress] = useState<Address>({
    id: 'checkout',
    label: 'Checkout',
    recipientName: user?.displayName || '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'Ghana',
    isDefault: true,
  });

  const selectedItems = useMemo(() => items.filter((item) => item.selected), [items]);
  const subtotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [selectedItems],
  );

  function setAddressField(field: keyof Address, value: string) {
    setAddress((current) => ({ ...current, [field]: value }));
  }

  async function initializePayment() {
    const apiUrl = process.env.EXPO_PUBLIC_API_URL;
    const callbackUrl = process.env.EXPO_PUBLIC_PAYSTACK_CALLBACK_URL;
    setError('');
    if (!apiUrl || !callbackUrl) {
      setError('Paystack API configuration is incomplete.');
      return;
    }
    if (!address.recipientName || !address.phone || !address.line1 || !address.city || !address.state || !address.postalCode) {
      setError('Complete the shipping address before payment.');
      return;
    }
    if (selectedItems.length === 0) {
      setError('Select at least one cart item.');
      return;
    }
    setLoading(true);
    try {
      if (!auth.currentUser) throw new Error('Sign in again before checkout.');
      const token = await auth.currentUser.getIdToken(true);
      console.log('PAY TOKEN uid:', auth.currentUser.uid, 'len:', token.length);
      const response = await fetch(`${apiUrl}/api/payments/initialize`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: selectedItems.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            variantId: item.variant?.id,
          })),
          shippingAddress: address,
          couponCode: typeof params.couponCode === 'string' ? params.couponCode : undefined,
        }),
      });
      const { payload } = await readJsonResponse(response);
      if (!response.ok) {
        const message =
          isRecord(payload) && typeof payload.error === 'string'
            ? payload.error
            : `Payment request failed (HTTP ${response.status}).`;
        throw new Error(message);
      }
      if (!isInitializeResponse(payload)) {
        throw new Error('Paystack initialization returned an invalid response.');
      }
      setAuthorizationUrl(payload.authorizationUrl);
    } catch (initializationError) {
      setError(initializationError instanceof Error ? initializationError.message : 'Paystack initialization failed.');
    } finally {
      setLoading(false);
    }
  }

  async function verifyPayment(reference: string) {
    if (verificationStarted.current) return;
    verificationStarted.current = true;
    setVerifying(true);
    setError('');
    try {
      const apiUrl = process.env.EXPO_PUBLIC_API_URL;
      if (!apiUrl) throw new Error('Payment verification configuration is incomplete.');
      if (!auth.currentUser) throw new Error('Sign in again before checkout.');
      const token = await auth.currentUser.getIdToken(true);
      console.log('PAY TOKEN uid:', auth.currentUser.uid, 'len:', token.length);
      const response = await fetch(`${apiUrl}/api/payments/verify`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ reference }),
      });
      const { payload } = await readJsonResponse(response);
      if (!response.ok) {
        const message =
          isRecord(payload) && typeof payload.error === 'string'
            ? payload.error
            : `Payment verification failed (HTTP ${response.status}).`;
        throw new Error(message);
      }
      if (!isVerifyResponse(payload)) throw new Error('Payment verification returned an invalid response.');
      clearSelectedItems();
      router.replace('/(tabs)/orders');
    } catch (verificationError) {
      setError(verificationError instanceof Error ? verificationError.message : 'Payment verification failed.');
      verificationStarted.current = false;
    } finally {
      setVerifying(false);
    }
  }

  if (authorizationUrl) {
    const callbackUrl = process.env.EXPO_PUBLIC_PAYSTACK_CALLBACK_URL;
    return (
      <SafeAreaView edges={['top', 'bottom']} style={styles.webviewScreen}>
        {verifying ? (
          <View style={styles.verifyingOverlay}>
            <ActivityIndicator size="large" color="#FB7701" />
            <Text style={styles.verifyingText}>Verifying payment...</Text>
          </View>
        ) : null}
        <WebView
          source={{ uri: authorizationUrl }}
          originWhitelist={['*']}
          javaScriptEnabled
          onShouldStartLoadWithRequest={(request) => {
            if (callbackUrl && request.url.startsWith(callbackUrl)) {
              const callback = new URL(request.url);
              const reference = callback.searchParams.get('reference') ?? callback.searchParams.get('trxref');
              if (reference) void verifyPayment(reference);
              return false;
            }
            return true;
          }}
          onError={() => setError('The Paystack payment page could not load.')}
        />
        {error ? (
          <View style={styles.webviewError}>
            <Text style={styles.webviewErrorText}>{error}</Text>
          </View>
        ) : null}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.headerButton}>
          <Ionicons name="chevron-back" size={24} color="#111827" />
        </Pressable>
        <Text style={styles.headerTitle}>Checkout</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Shipping address</Text>
          <View style={styles.fieldFull}>
            <Text style={styles.fieldLabel}>Full name</Text>
            <TextInput
              value={address.recipientName}
              onChangeText={(value) => setAddressField('recipientName', value)}
              style={styles.input}
            />
          </View>
          <View style={styles.fieldFull}>
            <Text style={styles.fieldLabel}>Phone</Text>
            <TextInput
              value={address.phone}
              onChangeText={(value) => setAddressField('phone', value)}
              keyboardType="phone-pad"
              style={styles.input}
            />
          </View>
          <View style={styles.fieldFull}>
            <Text style={styles.fieldLabel}>Address line</Text>
            <TextInput
              value={address.line1}
              onChangeText={(value) => setAddressField('line1', value)}
              style={styles.input}
            />
          </View>
          <View style={styles.twoColumnRow}>
            <View style={styles.fieldHalf}>
              <Text style={styles.fieldLabel}>City</Text>
              <TextInput value={address.city} onChangeText={(value) => setAddressField('city', value)} style={styles.input} />
            </View>
            <View style={styles.fieldHalf}>
              <Text style={styles.fieldLabel}>Region / State</Text>
              <TextInput value={address.state} onChangeText={(value) => setAddressField('state', value)} style={styles.input} />
            </View>
          </View>
          <View style={styles.twoColumnRow}>
            <View style={styles.fieldHalf}>
              <Text style={styles.fieldLabel}>Postal code</Text>
              <TextInput value={address.postalCode} onChangeText={(value) => setAddressField('postalCode', value)} style={styles.input} />
            </View>
            <View style={styles.fieldHalf}>
              <Text style={styles.fieldLabel}>Country</Text>
              <TextInput value={address.country} onChangeText={(value) => setAddressField('country', value)} style={styles.input} />
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Order summary</Text>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Items</Text>
            <Text style={styles.summaryValue}>{selectedItems.length}</Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>Subtotal</Text>
            <Text style={styles.summaryValue}>GH₵{subtotal.toFixed(2)}</Text>
          </View>
        </View>

        {error ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={20} color="#C82027" />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <Pressable
          disabled={loading}
          onPress={initializePayment}
          style={[styles.payButton, loading ? styles.payButtonDisabled : null]}>
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.payButtonText}>Pay with Paystack</Text>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F4F4F4' },
  webviewScreen: { flex: 1, backgroundColor: '#FFFFFF' },
  header: { height: 56, flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: '#F0F0F0', backgroundColor: '#FFFFFF', paddingHorizontal: 8 },
  headerButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '900', color: '#0F172A' },
  headerSpacer: { width: 48 },
  scrollContent: { padding: 16, paddingBottom: 32 },
  card: { borderRadius: 16, backgroundColor: '#FFFFFF', padding: 16, marginBottom: 12 },
  cardTitle: { marginBottom: 12, fontSize: 17, fontWeight: '900', color: '#0F172A' },
  fieldFull: { marginTop: 8 },
  fieldLabel: { marginBottom: 6, fontSize: 12, fontWeight: '700', color: '#475569' },
  input: { height: 48, borderWidth: 1, borderColor: '#E5E7EB', borderRadius: 10, backgroundColor: '#FFFFFF', paddingHorizontal: 12, color: '#0F172A' },
  twoColumnRow: { flexDirection: 'row', gap: 10, marginTop: 8 },
  fieldHalf: { flex: 1 },
  summaryRow: { height: 36, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  summaryLabel: { fontSize: 13, color: '#64748B' },
  summaryValue: { fontSize: 14, fontWeight: '800', color: '#1E293B' },
  errorBanner: { minHeight: 48, flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#FECACA', borderRadius: 10, backgroundColor: '#FFF1F2', paddingHorizontal: 12 },
  errorText: { flex: 1, marginLeft: 8, fontSize: 13, color: '#C82027' },
  payButton: { height: 52, marginTop: 16, alignItems: 'center', justifyContent: 'center', borderRadius: 26, backgroundColor: '#FB7701' },
  payButtonDisabled: { opacity: 0.7 },
  payButtonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '900' },
  verifyingOverlay: { position: 'absolute', zIndex: 10, top: 0, bottom: 0, left: 0, right: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.92)' },
  verifyingText: { marginTop: 12, fontWeight: '700', color: '#334155' },
  webviewError: { position: 'absolute', left: 16, right: 16, bottom: 16, borderRadius: 12, backgroundColor: '#0F172A', padding: 16 },
  webviewErrorText: { color: '#FFFFFF', fontSize: 13 },
});

export default function CheckoutScreen() {
  return (
    <ProtectedRoute>
      <CheckoutContent />
    </ProtectedRoute>
  );
}
