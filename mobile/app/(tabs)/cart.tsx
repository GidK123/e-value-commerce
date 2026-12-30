import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useCartStore } from '@/store/cartStore';

const SHIPPING_THRESHOLD = 50;

function isCouponResponse(
  value: unknown,
): value is { discountPercent: number } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'discountPercent' in value &&
    typeof value.discountPercent === 'number'
  );
}

export default function CartScreen() {
  const router = useRouter();
  const items = useCartStore((state) => state.items);
  const toggleItem = useCartStore((state) => state.toggleItem);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const selectAll = useCartStore((state) => state.selectAll);
  const [couponCode, setCouponCode] = useState('');
  const [couponDiscount, setCouponDiscount] = useState(0);
  const [couponError, setCouponError] = useState('');
  const [validating, setValidating] = useState(false);

  const selectedSubtotal = useMemo(
    () =>
      items
        .filter((item) => item.selected)
        .reduce(
          (subtotal, item) => subtotal + item.price * item.quantity,
          0,
        ),
    [items],
  );
  const allSelected =
    items.length > 0 && items.every((item) => item.selected);
  const shippingProgress = Math.min(
    1,
    selectedSubtotal / SHIPPING_THRESHOLD,
  );
  const discountAmount = selectedSubtotal * (couponDiscount / 100);
  const total = Math.max(0, selectedSubtotal - discountAmount);

  async function validateCoupon() {
    const apiUrl = process.env.EXPO_PUBLIC_API_URL;
    const code = couponCode.trim().toUpperCase();

    setCouponError('');
    setCouponDiscount(0);

    if (!code) {
      setCouponError('Enter a coupon code.');
      return;
    }

    if (!apiUrl) {
      setCouponError('API URL is not configured.');
      return;
    }

    setValidating(true);

    try {
      const response = await fetch(`${apiUrl}/api/coupons/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code, subtotal: selectedSubtotal }),
      });
      const payload: unknown = await response.json();

      if (!response.ok) {
        const message =
          typeof payload === 'object' &&
          payload !== null &&
          'error' in payload &&
          typeof payload.error === 'string'
            ? payload.error
            : 'Coupon validation failed.';
        throw new Error(message);
      }

      if (!isCouponResponse(payload)) {
        throw new Error('The coupon API returned an invalid response.');
      }

      setCouponDiscount(payload.discountPercent);
    } catch (validationError: unknown) {
      setCouponError(
        validationError instanceof Error
          ? validationError.message
          : 'Coupon validation failed.',
      );
    } finally {
      setValidating(false);
    }
  }

  const header = (
    <View className="px-4 pb-3 pt-5">
      <View className="flex-row items-center">
        <Pressable onPress={() => router.back()} className="mr-2 h-12 w-12 items-center justify-center">
          <Ionicons name="chevron-back" size={24} color="#111827" />
        </Pressable>
        <Pressable onPress={() => selectAll(!allSelected)} className={`mr-2 h-12 w-12 items-center justify-center rounded-full ${allSelected ? 'bg-black' : 'border-2 border-slate-400'}`}>
          {allSelected && <Ionicons name="checkmark" size={16} color="white" />}
        </Pressable>
        <Text className="flex-1 text-xl font-black text-slate-900">Cart ({items.length})</Text>
        <Ionicons name="list-outline" size={23} color="#111827" />
      </View>
      {items.length > 0 && (
        <>
          <View className="mt-4 flex-row items-center rounded-xl bg-[#FFF5EE] px-3 py-3">
            <Ionicons name="checkmark-circle" size={20} color="#138808" />
            <Text className="ml-2 flex-1 text-xs font-bold text-slate-800">Free shipping special for you</Text>
            <Text className="text-[10px] font-bold text-[#C82027]">Limited-time</Text>
          </View>

          <View className="mt-4 rounded-2xl bg-white p-4">
            <View className="flex-row justify-between">
              <Text className="text-sm font-semibold text-slate-700">
                Free shipping progress
              </Text>
              <Text className="text-sm font-bold text-rose-600">
                GH₵{selectedSubtotal.toFixed(2)} / GH₵{SHIPPING_THRESHOLD}
              </Text>
            </View>
            <View className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
              <View
                className="h-full rounded-full bg-rose-600"
                style={{ width: `${shippingProgress * 100}%` }}
              />
            </View>
          </View>

          <View className="mt-4 rounded-2xl bg-white p-4">
            <Text className="font-bold text-slate-900">Promo code</Text>
            <View className="mt-3 flex-row">
              <TextInput
                value={couponCode}
                onChangeText={setCouponCode}
                autoCapitalize="characters"
                placeholder="Enter code"
                className="flex-1 rounded-l-xl bg-slate-100 px-4 text-slate-900"
              />
              <Pressable
                disabled={validating}
                onPress={validateCoupon}
                className="items-center justify-center rounded-r-xl bg-slate-900 px-5">
                {validating ? (
                  <ActivityIndicator color="white" />
                ) : (
                  <Text className="font-bold text-white">Apply</Text>
                )}
              </Pressable>
            </View>
            {couponError.length > 0 && (
              <Text className="mt-2 text-sm text-rose-600">{couponError}</Text>
            )}
            {couponDiscount > 0 && (
              <Text className="mt-2 text-sm font-semibold text-emerald-600">
                Coupon applied: {couponDiscount}% off
              </Text>
            )}
          </View>
        </>
      )}
    </View>
  );

  const footer =
    items.length > 0 ? (
      <View className="border-t border-slate-200 bg-white px-4 py-3">
      <View className="flex-row justify-between">
        <Text className="text-sm text-slate-500">Subtotal</Text>
        <Text className="font-semibold text-slate-800">
          GH₵{selectedSubtotal.toFixed(2)}
        </Text>
      </View>
      {couponDiscount > 0 && (
        <View className="mt-2 flex-row justify-between">
          <Text className="text-sm text-slate-500">Coupon</Text>
          <Text className="font-semibold text-emerald-600">
            -GH₵{discountAmount.toFixed(2)}
          </Text>
        </View>
      )}
      <View className="mt-3 flex-row justify-between border-t border-slate-100 pt-3">
        <Text className="text-lg font-black text-slate-900">Total</Text>
        <Text className="text-lg font-black text-rose-600">
          GH₵{total.toFixed(2)}
        </Text>
      </View>
      <Pressable
        disabled={selectedSubtotal === 0}
        onPress={() =>
          router.push({
            pathname: '/checkout',
            params: { couponCode: couponCode.trim() },
          })
        }
        className={`mt-4 items-center rounded-xl py-4 ${
          selectedSubtotal === 0 ? 'bg-slate-300' : 'bg-[#FB7701]'
        }`}>
        <Text className="font-bold text-white">Checkout</Text>
      </Pressable>
      </View>
    ) : undefined;

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-slate-50">
      <FlatList
        data={items}
        keyExtractor={(item) =>
          `${item.productId}-${item.variant?.id ?? 'standard'}`
        }
        ListHeaderComponent={header}
        ListFooterComponent={footer}
        ListEmptyComponent={
          <View className="items-center px-8 py-20">
            <Ionicons name="cart-outline" size={48} color="#94a3b8" />
            <Text className="mt-4 text-xl font-black text-slate-900">
              Your cart is empty
            </Text>
          </View>
        }
        contentContainerStyle={{ paddingBottom: 24 }}
        renderItem={({ item }) => (
          <View className="mx-4 mb-3 flex-row rounded-2xl bg-white p-3">
            <Pressable
              onPress={() =>
                toggleItem(item.productId, item.variant?.id)
              }
              className={`mr-3 h-12 w-12 items-center justify-center rounded-md border ${
                item.selected
                  ? 'border-black bg-black'
                  : 'border-slate-300'
              }`}>
              {item.selected && (
                <Ionicons name="checkmark" size={17} color="white" />
              )}
            </Pressable>
            <Image
              source={{ uri: item.image }}
              className="h-24 w-24 rounded-xl"
            />
            <View className="ml-3 flex-1">
              <Text numberOfLines={2} className="font-semibold text-slate-800">
                {item.title}
              </Text>
              {item.variant && (
                <Text className="mt-1 text-xs text-slate-500">
                  {item.variant.label}: {item.variant.value}
                </Text>
              )}
              <Text className="mt-2 font-black text-[#C82027]">
                GH₵{item.price.toFixed(2)}
              </Text>
              <View className="mt-2 flex-row items-center justify-between">
                <View className="flex-row items-center rounded-lg bg-slate-100">
                  <Pressable
                    onPress={() =>
                      setQuantity(
                        item.productId,
                        item.quantity - 1,
                        item.variant?.id,
                      )
                    }
                    className="h-12 w-12 items-center justify-center">
                    <Ionicons name="remove" size={17} color="#334155" />
                  </Pressable>
                  <Text className="w-8 text-center font-bold text-slate-800">
                    {item.quantity}
                  </Text>
                  <Pressable
                    onPress={() =>
                      setQuantity(
                        item.productId,
                        item.quantity + 1,
                        item.variant?.id,
                      )
                    }
                    className="h-12 w-12 items-center justify-center">
                    <Ionicons name="add" size={17} color="#334155" />
                  </Pressable>
                </View>
                <Pressable
                  onPress={() =>
                    removeItem(item.productId, item.variant?.id)
                  }
                  className="h-12 w-12 items-center justify-center">
                  <Ionicons name="trash-outline" size={19} color="#94a3b8" />
                </Pressable>
              </View>
            </View>
          </View>
        )}
      />
    </SafeAreaView>
  );
}
