import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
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

function isInitializeResponse(
  value: unknown,
): value is {
  authorizationUrl: string;
  reference: string;
} {
  return (
    typeof value === 'object' &&
    value !== null &&
    'authorizationUrl' in value &&
    typeof value.authorizationUrl === 'string' &&
    'reference' in value &&
    typeof value.reference === 'string'
  );
}

function isVerifyResponse(value: unknown): value is { orderId: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'orderId' in value &&
    typeof value.orderId === 'string'
  );
}

function CheckoutContent() {
  const router = useRouter();
  const params = useLocalSearchParams<{ couponCode?: string }>();
  const { user } = useAuth();
  const items = useCartStore((state) => state.items);
  const clearCart = useCartStore((state) => state.clearCart);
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
    country: 'Nigeria',
    isDefault: true,
  });

  const selectedItems = useMemo(
    () => items.filter((item) => item.selected),
    [items],
  );
  const subtotal = useMemo(
    () =>
      selectedItems.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0,
      ),
    [selectedItems],
  );

  function setAddressField(
    field: keyof Address,
    value: string | boolean,
  ) {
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

    if (
      !address.recipientName ||
      !address.phone ||
      !address.line1 ||
      !address.city ||
      !address.state ||
      !address.postalCode
    ) {
      setError('Complete the shipping address before payment.');
      return;
    }

    if (selectedItems.length === 0) {
      setError('Select at least one cart item.');
      return;
    }

    setLoading(true);

    try {
      const token = await auth.currentUser?.getIdToken();

      if (!token) {
        throw new Error('Sign in again before checkout.');
      }

      const response = await fetch(`${apiUrl}/api/payments/initialize`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          items: selectedItems.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            variantId: item.variant?.id,
          })),
          shippingAddress: address,
          couponCode:
            typeof params.couponCode === 'string'
              ? params.couponCode
              : undefined,
        }),
      });
      const payload: unknown = await response.json();

      if (!response.ok) {
        const message =
          typeof payload === 'object' &&
          payload !== null &&
          'error' in payload &&
          typeof payload.error === 'string'
            ? payload.error
            : 'Paystack initialization failed.';
        throw new Error(message);
      }

      if (!isInitializeResponse(payload)) {
        throw new Error('Paystack initialization returned an invalid response.');
      }

      setAuthorizationUrl(payload.authorizationUrl);
    } catch (initializationError: unknown) {
      setError(
        initializationError instanceof Error
          ? initializationError.message
          : 'Paystack initialization failed.',
      );
    } finally {
      setLoading(false);
    }
  }

  async function verifyPayment(reference: string) {
    if (verificationStarted.current) {
      return;
    }

    verificationStarted.current = true;
    setVerifying(true);
    setError('');

    try {
      const apiUrl = process.env.EXPO_PUBLIC_API_URL;
      const token = await auth.currentUser?.getIdToken();

      if (!apiUrl || !token) {
        throw new Error('Payment verification configuration is incomplete.');
      }

      const response = await fetch(`${apiUrl}/api/payments/verify`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ reference }),
      });
      const payload: unknown = await response.json();

      if (!response.ok) {
        const message =
          typeof payload === 'object' &&
          payload !== null &&
          'error' in payload &&
          typeof payload.error === 'string'
            ? payload.error
            : 'Payment verification failed.';
        throw new Error(message);
      }

      if (!isVerifyResponse(payload)) {
        throw new Error('Payment verification returned an invalid response.');
      }

      clearCart();
      router.replace('/(tabs)/orders');
    } catch (verificationError: unknown) {
      setError(
        verificationError instanceof Error
          ? verificationError.message
          : 'Payment verification failed.',
      );
      verificationStarted.current = false;
    } finally {
      setVerifying(false);
    }
  }

  if (authorizationUrl) {
    const callbackUrl = process.env.EXPO_PUBLIC_PAYSTACK_CALLBACK_URL;

    return (
      <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-white">
        {verifying && (
          <View className="absolute inset-0 z-10 items-center justify-center bg-white/90">
            <ActivityIndicator size="large" color="#e11d48" />
            <Text className="mt-3 font-semibold text-slate-700">
              Verifying payment...
            </Text>
          </View>
        )}
        <WebView
          source={{ uri: authorizationUrl }}
          originWhitelist={['*']}
          javaScriptEnabled
          onShouldStartLoadWithRequest={(request) => {
            if (callbackUrl && request.url.startsWith(callbackUrl)) {
              const callback = new URL(request.url);
              const reference =
                callback.searchParams.get('reference') ??
                callback.searchParams.get('trxref');

              if (reference) {
                void verifyPayment(reference);
              }

              return false;
            }

            return true;
          }}
          onError={() => setError('The Paystack payment page could not load.')}
        />
        {error.length > 0 && (
          <View className="absolute bottom-5 left-5 right-5 rounded-xl bg-slate-900 p-4">
            <Text className="text-sm text-white">{error}</Text>
          </View>
        )}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-slate-50">
      <View className="h-14 flex-row items-center px-4">
        <Pressable
          onPress={() => router.back()}
          className="h-12 w-12 items-center justify-center rounded-full bg-white">
          <Ionicons name="chevron-back" size={24} color="#0f172a" />
        </Pressable>
        <Text className="ml-3 text-xl font-black text-slate-900">
          Checkout
        </Text>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <View className="rounded-2xl bg-white p-4">
          <Text className="text-lg font-black text-slate-900">
            Shipping address
          </Text>
          {[
            ['recipientName', 'Full name'],
            ['phone', 'Phone'],
            ['line1', 'Address line'],
            ['city', 'City'],
            ['state', 'State'],
            ['postalCode', 'Postal code'],
            ['country', 'Country'],
          ].map(([field, placeholder]) => (
            <TextInput
              key={field}
              value={address[field as keyof Address] as string}
              onChangeText={(value) =>
                setAddressField(field as keyof Address, value)
              }
              placeholder={placeholder}
              className="mt-3 rounded-xl bg-slate-100 px-4 py-3 text-slate-900"
            />
          ))}
        </View>

        <View className="mt-4 rounded-2xl bg-white p-4">
          <Text className="text-lg font-black text-slate-900">
            Order summary
          </Text>
          <View className="mt-3 flex-row justify-between">
            <Text className="text-sm text-slate-500">Items</Text>
            <Text className="font-semibold text-slate-800">
              {selectedItems.length}
            </Text>
          </View>
          <View className="mt-2 flex-row justify-between">
            <Text className="text-sm text-slate-500">Subtotal</Text>
            <Text className="font-semibold text-slate-800">
              GH₵{subtotal.toFixed(2)}
            </Text>
          </View>
        </View>

        {error.length > 0 && (
          <Text className="mt-4 text-sm text-rose-600">{error}</Text>
        )}

        <Pressable
          disabled={loading}
          onPress={initializePayment}
          className="mt-5 items-center rounded-xl bg-rose-600 py-4">
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text className="font-bold text-white">Pay with Paystack</Text>
          )}
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

export default function CheckoutScreen() {
  return (
    <ProtectedRoute>
      <CheckoutContent />
    </ProtectedRoute>
  );
}
