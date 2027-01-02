import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { useEffect } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useCartStore } from '@/store/cartStore';
import { EmptyState, PrimaryButton, ScreenHeader, SectionCard } from '@/components/ui/Primitives';
import { db } from '@/lib/firebase';
import { doc, getDoc, onSnapshot } from 'firebase/firestore';

const DEFAULT_SHIPPING_THRESHOLD = 350;

function isCouponResponse(value: unknown): value is { discountPercent: number } {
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
  const [shippingThreshold, setShippingThreshold] = useState(
    DEFAULT_SHIPPING_THRESHOLD,
  );

  useEffect(() => {
    let cancelled = false;

    async function loadInitialThreshold() {
      try {
        const snapshot = await getDoc(doc(db, 'storeSettings', 'main'));
        const value = Number(snapshot.data()?.freeShippingThreshold);
        if (!cancelled && Number.isFinite(value) && value >= 0) {
          setShippingThreshold(value);
        }
      } catch {
        if (!cancelled) setShippingThreshold(DEFAULT_SHIPPING_THRESHOLD);
      }
    }

    void loadInitialThreshold();
    const unsubscribe = onSnapshot(
      doc(db, 'storeSettings', 'main'),
      (snapshot) => {
        const value = Number(snapshot.data()?.freeShippingThreshold);
        if (Number.isFinite(value) && value >= 0) {
          setShippingThreshold(value);
        }
      },
      () => setShippingThreshold(DEFAULT_SHIPPING_THRESHOLD),
    );

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, []);

  const selectedSubtotal = useMemo(
    () =>
      items
        .filter((item) => item.selected)
        .reduce((sum, item) => sum + item.price * item.quantity, 0),
    [items],
  );
  const allSelected = items.length > 0 && items.every((item) => item.selected);
  const shippingProgress = Math.min(1, selectedSubtotal / shippingThreshold);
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
      const text = await response.text();
      let payload: unknown = null;
      try {
        payload = text ? JSON.parse(text) : null;
      } catch {
        throw new Error(`Coupon server returned invalid JSON (HTTP ${response.status}).`);
      }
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
    } catch (error) {
      setCouponError(error instanceof Error ? error.message : 'Coupon validation failed.');
    } finally {
      setValidating(false);
    }
  }

  const scrollHeader = (
    <View style={styles.headerContent}>
      {items.length > 0 ? (
        <>
          <SectionCard style={styles.shippingBanner}>
            <View style={styles.shippingBannerLeft}>
              <Ionicons name="checkmark-circle" size={20} color="#138808" />
              <Text style={styles.shippingBannerText}>Free shipping special for you</Text>
            </View>
            <Text style={styles.limitedText}>Limited-time</Text>
          </SectionCard>

          <SectionCard style={styles.progressCard}>
            <View style={styles.progressLabels}>
              <Text style={styles.progressTitle}>Free shipping progress</Text>
              <Text style={styles.progressValue}>
                GH₵{selectedSubtotal.toFixed(2)} / GH₵{shippingThreshold.toFixed(2)}
              </Text>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${shippingProgress * 100}%` }]} />
            </View>
          </SectionCard>

          <SectionCard style={styles.promoCard}>
            <Text style={styles.promoTitle}>Promo code</Text>
            <View style={styles.promoRow}>
              <TextInput
                value={couponCode}
                onChangeText={setCouponCode}
                autoCapitalize="characters"
                placeholder="Enter code"
                placeholderTextColor="#94A3B8"
                style={styles.promoInput}
              />
              <Pressable disabled={validating} onPress={validateCoupon} style={styles.applyButton}>
                {validating ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.applyText}>Apply</Text>
                )}
              </Pressable>
            </View>
            {couponError ? <Text style={styles.errorText}>{couponError}</Text> : null}
            {couponDiscount > 0 ? (
              <Text style={styles.couponSuccess}>Coupon applied: {couponDiscount}% off</Text>
            ) : null}
          </SectionCard>
        </>
      ) : null}
    </View>
  );

  const footer = items.length > 0 ? (
    <View style={styles.summaryFooter}>
      <View style={styles.totalBlock}>
        <View style={styles.totalLine}>
          <Text style={styles.totalLabel}>Subtotal</Text>
          <Text style={styles.totalValue}>GH₵{selectedSubtotal.toFixed(2)}</Text>
        </View>
        {couponDiscount > 0 ? (
          <View style={styles.totalLine}>
            <Text style={styles.totalLabel}>Coupon</Text>
            <Text style={styles.discountValue}>-GH₵{discountAmount.toFixed(2)}</Text>
          </View>
        ) : null}
        <View style={styles.grandTotalLine}>
          <Text style={styles.grandTotalLabel}>Total</Text>
          <Text style={styles.grandTotalValue}>GH₵{total.toFixed(2)}</Text>
        </View>
      </View>
      <PrimaryButton
        label="Checkout"
        disabled={selectedSubtotal === 0}
        onPress={() => router.push({ pathname: '/checkout', params: { couponCode: couponCode.trim() } })}
        style={{ minWidth: 132, borderRadius: 26 }}
      />
    </View>
  ) : undefined;

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <ScreenHeader
        title={`Cart (${items.length})`}
        onBack={() => router.back()}
        action={
          <Pressable
            onPress={() => selectAll(!allSelected)}
            accessibilityLabel="Select all cart items"
            style={[styles.checkButton, allSelected ? styles.checkButtonActive : styles.checkButtonInactive]}>
            {allSelected ? <Ionicons name="checkmark" size={16} color="#FFFFFF" /> : null}
          </Pressable>
        }
      />

      <FlatList
        style={styles.cartScroll}
        data={items}
        keyExtractor={(item) => `${item.productId}-${item.variant?.id ?? 'standard'}`}
        ListHeaderComponent={scrollHeader}
        ListEmptyComponent={
          <SectionCard style={styles.emptyState}>
            <EmptyState title="Your cart is empty" subtitle="Add products to continue." icon="cart-outline" />
          </SectionCard>
        }
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <SectionCard style={styles.itemCard}>
            <Pressable
              onPress={() => toggleItem(item.productId, item.variant?.id)}
              style={[styles.itemCheck, item.selected ? styles.itemCheckActive : styles.itemCheckInactive]}>
              {item.selected ? <Ionicons name="checkmark" size={16} color="#FFFFFF" /> : null}
            </Pressable>
            <Image source={{ uri: item.image }} style={styles.itemImage} />
            <View style={styles.itemDetails}>
              <View style={styles.itemTitleRow}>
                <View style={styles.itemTitleBlock}>
                  <Text numberOfLines={2} style={styles.itemTitle}>{item.title}</Text>
                  {item.variant ? (
                    <Text style={styles.variantText}>{item.variant.label}: {item.variant.value}</Text>
                  ) : null}
                </View>
                <Pressable
                  onPress={() => removeItem(item.productId, item.variant?.id)}
                  style={styles.trashButton}>
                  <Ionicons name="trash-outline" size={20} color="#94A3B8" />
                </Pressable>
              </View>
              <Text style={styles.itemPrice}>GH₵{item.price.toFixed(2)}</Text>
              <View style={styles.quantityRow}>
                <Pressable
                  onPress={() => setQuantity(item.productId, item.quantity - 1, item.variant?.id)}
                  style={styles.quantityButton}>
                  <Ionicons name="remove" size={18} color="#334155" />
                </Pressable>
                <Text style={styles.quantityText}>{item.quantity}</Text>
                <Pressable
                  onPress={() => setQuantity(item.productId, item.quantity + 1, item.variant?.id)}
                  style={styles.quantityButton}>
                  <Ionicons name="add" size={18} color="#334155" />
                </Pressable>
              </View>
            </View>
          </SectionCard>
        )}
      />
      {footer}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, overflow: 'hidden', paddingBottom: 64, backgroundColor: '#F4F4F4' },
  cartScroll: { flex: 1, minHeight: 0 },
  listContent: { paddingBottom: 16 },
  headerContent: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 },
  headerRow: { height: 56, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, backgroundColor: '#F4F4F4' },
  headerButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  checkButton: { width: 48, height: 48, marginHorizontal: 4, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  checkButtonActive: { backgroundColor: '#111827' },
  checkButtonInactive: { borderWidth: 2, borderColor: '#94A3B8', backgroundColor: '#FFFFFF' },
  cartTitle: { flex: 1, fontSize: 20, fontWeight: '900', color: '#0F172A' },
  shippingBanner: { minHeight: 48, marginTop: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderRadius: 12, backgroundColor: '#FFF5EE', paddingHorizontal: 12 },
  shippingBannerLeft: { flexDirection: 'row', alignItems: 'center' },
  shippingBannerText: { marginLeft: 8, fontSize: 13, fontWeight: '700', color: '#1E293B' },
  limitedText: { fontSize: 10, fontWeight: '800', color: '#C82027' },
  progressCard: { marginTop: 12, borderRadius: 16, backgroundColor: '#FFFFFF', padding: 16 },
  progressLabels: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  progressTitle: { fontSize: 13, fontWeight: '700', color: '#475569' },
  progressValue: { fontSize: 12, fontWeight: '800', color: '#C82027' },
  progressTrack: { height: 8, marginTop: 12, overflow: 'hidden', borderRadius: 4, backgroundColor: '#E2E8F0' },
  progressFill: { height: 8, borderRadius: 4, backgroundColor: '#138808' },
  promoCard: { marginTop: 12, borderRadius: 16, backgroundColor: '#FFFFFF', padding: 16 },
  promoTitle: { fontSize: 14, fontWeight: '800', color: '#0F172A' },
  promoRow: { height: 48, marginTop: 12, flexDirection: 'row' },
  promoInput: { flex: 1, borderWidth: 1, borderColor: '#E2E8F0', borderTopLeftRadius: 10, borderBottomLeftRadius: 10, backgroundColor: '#F8FAFC', paddingHorizontal: 12, color: '#0F172A' },
  applyButton: { width: 88, alignItems: 'center', justifyContent: 'center', borderTopRightRadius: 10, borderBottomRightRadius: 10, backgroundColor: '#111827' },
  applyText: { color: '#FFFFFF', fontWeight: '800' },
  errorText: { marginTop: 8, fontSize: 12, color: '#C82027' },
  couponSuccess: { marginTop: 8, fontSize: 12, fontWeight: '700', color: '#138808' },
  summaryFooter: { flexShrink: 0, minHeight: 116, flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: '#E5E7EB', backgroundColor: '#FFFFFF', paddingHorizontal: 16, paddingVertical: 10 },
  totalBlock: { flex: 1, marginRight: 12 },
  totalLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  totalLabel: { fontSize: 12, color: '#64748B' },
  totalValue: { fontSize: 13, fontWeight: '700', color: '#1E293B' },
  discountValue: { fontSize: 13, fontWeight: '700', color: '#138808' },
  grandTotalLine: { marginTop: 4, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  grandTotalLabel: { fontSize: 15, fontWeight: '900', color: '#0F172A' },
  grandTotalValue: { fontSize: 16, fontWeight: '900', color: '#C82027' },
  checkoutButton: { height: 52, minWidth: 132, alignItems: 'center', justifyContent: 'center', borderRadius: 26, backgroundColor: '#FB7701', paddingHorizontal: 18 },
  checkoutDisabled: { backgroundColor: '#CBD5E1' },
  checkoutText: { color: '#FFFFFF', fontWeight: '900' },
  emptyState: { alignItems: 'center', paddingVertical: 80 },
  emptyText: { marginTop: 16, fontSize: 18, fontWeight: '900', color: '#0F172A' },
  itemCard: { minHeight: 136, marginHorizontal: 16, marginBottom: 12, flexDirection: 'row', borderRadius: 16, backgroundColor: '#FFFFFF', padding: 12 },
  itemCheck: { width: 48, height: 48, marginRight: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 24 },
  itemCheckActive: { backgroundColor: '#111827' },
  itemCheckInactive: { borderWidth: 2, borderColor: '#CBD5E1', backgroundColor: '#FFFFFF' },
  itemImage: { width: 96, height: 112, borderRadius: 12, backgroundColor: '#F1F5F9' },
  itemDetails: { flex: 1, marginLeft: 12 },
  itemTitleRow: { minHeight: 54, flexDirection: 'row', justifyContent: 'space-between' },
  itemTitleBlock: { flex: 1, paddingRight: 8 },
  itemTitle: { fontSize: 14, fontWeight: '700', color: '#1E293B' },
  variantText: { marginTop: 4, fontSize: 11, color: '#64748B' },
  trashButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  itemPrice: { marginTop: 4, fontSize: 16, fontWeight: '900', color: '#C82027' },
  quantityRow: { height: 40, marginTop: 8, flexDirection: 'row', alignSelf: 'flex-end', alignItems: 'center', borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 8, backgroundColor: '#FFFFFF' },
  quantityButton: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  quantityText: { width: 32, textAlign: 'center', fontSize: 13, fontWeight: '800', color: '#0F172A' },
});
