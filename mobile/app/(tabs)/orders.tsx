import { Ionicons } from '@expo/vector-icons';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import { auth, db } from '@/lib/firebase';

import type {
  Order,
  OrderItem,
  OrderStatus,
} from '../../shared/types';

const STATUS_COLORS: Record<OrderStatus, string> = {
  Pending: 'bg-slate-100 text-slate-700',
  Processing: 'bg-amber-100 text-amber-700',
  Shipped: 'bg-blue-100 text-blue-700',
  Delivered: 'bg-emerald-100 text-emerald-700',
};

function getCreatedAtMillis(value: unknown) {
  if (typeof value === 'string') {
    return new Date(value).getTime();
  }

  if (value instanceof Date) {
    return value.getTime();
  }

  if (
    typeof value === 'object' &&
    value !== null &&
    'toDate' in value &&
    typeof value.toDate === 'function'
  ) {
    return value.toDate().getTime();
  }

  return 0;
}

function formatDate(value: Order['createdAt']) {
  const millis = getCreatedAtMillis(value);

  return millis > 0 ? new Date(millis).toLocaleDateString() : '';
}

function ReviewModal({
  item,
  visible,
  onClose,
}: {
  item: OrderItem | null;
  visible: boolean;
  onClose: () => void;
}) {
  const { user } = useAuth();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  async function submitReview() {
    if (!user || !item) {
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      await addDoc(collection(db, 'reviews'), {
        productId: item.productId,
        userId: user.uid,
        userName: user.displayName || user.email || 'Customer',
        rating,
        comment: comment.trim(),
        createdAt: serverTimestamp(),
      });
      setComment('');
      onClose();
    } catch (reviewError: unknown) {
      setError(
        reviewError instanceof Error
          ? reviewError.message
          : 'Review submission failed.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/40">
        <View className="rounded-t-3xl bg-white p-5">
          <View className="flex-row items-center justify-between">
            <Text className="text-xl font-black text-slate-900">
              Review item
            </Text>
            <Pressable onPress={onClose}>
              <Ionicons name="close" size={24} color="#64748b" />
            </Pressable>
          </View>
          {item && (
            <Text className="mt-2 text-sm text-slate-500">{item.title}</Text>
          )}
          <View className="mt-5 flex-row">
            {[1, 2, 3, 4, 5].map((value) => (
              <Pressable
                key={value}
                onPress={() => setRating(value)}
                className="mr-2">
                <Ionicons
                  name={value <= rating ? 'star' : 'star-outline'}
                  size={30}
                  color="#f59e0b"
                />
              </Pressable>
            ))}
          </View>
          <TextInput
            value={comment}
            onChangeText={setComment}
            placeholder="Share your experience"
            multiline
            numberOfLines={4}
            textAlignVertical="top"
            className="mt-4 rounded-xl bg-slate-100 px-4 py-3 text-slate-900"
          />
          {error.length > 0 && (
            <Text className="mt-3 text-sm text-rose-600">{error}</Text>
          )}
          <Pressable
            disabled={submitting}
            onPress={submitReview}
            className="mt-5 items-center rounded-xl bg-rose-600 py-4">
            {submitting ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="font-bold text-white">Submit Review</Text>
            )}
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

function OrdersContent() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reviewItem, setReviewItem] = useState<OrderItem | null>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const uid = user.uid;
    let cancelled = false;
    async function loadOrders() {
      try {
        const apiUrl = process.env.EXPO_PUBLIC_API_URL;
        if (!apiUrl) throw new Error('API configuration is incomplete.');
        const token = await auth.currentUser?.getIdToken(true);
        if (!token) throw new Error('Sign in again.');
        const response = await fetch(
          `${apiUrl}/api/orders?userId=${encodeURIComponent(uid)}`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        const payload = await response.json() as { orders?: Order[]; error?: string };
        if (!response.ok) throw new Error(payload.error || 'Orders fetch failed.');
        if (!cancelled) setOrders(Array.isArray(payload.orders) ? payload.orders : []);
      } catch (ordersError) {
        if (!cancelled) {
          setError(
            ordersError instanceof Error
              ? ordersError.message
              : 'Orders fetch failed.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    setLoading(true);
    setError('');
    void loadOrders();

    return () => {
      cancelled = true;
    };
  }, [user]);

  if (loading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-slate-50">
        <ActivityIndicator size="large" color="#e11d48" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-slate-50">
      <FlatList
        data={orders}
        keyExtractor={(order) => order.id}
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        ListHeaderComponent={
          <View className="mb-4">
            <Text className="text-2xl font-black text-slate-900">
              Your Orders
            </Text>
            {error.length > 0 && (
              <Text className="mt-2 text-sm text-rose-600">{error}</Text>
            )}
          </View>
        }
        ListEmptyComponent={
          <View className="items-center px-8 py-20">
            <Ionicons name="receipt-outline" size={48} color="#94a3b8" />
            <Text className="mt-4 text-xl font-black text-slate-900">
              No orders yet
            </Text>
          </View>
        }
        renderItem={({ item: order }) => (
          <View className="mb-4 rounded-2xl bg-white p-4">
            <View className="flex-row items-center justify-between">
              <View>
                <Text className="font-bold text-slate-900">
                  Order #{order.id.slice(-8)}
                </Text>
                <Text className="mt-1 text-xs text-slate-500">
                  {formatDate(order.createdAt)}
                </Text>
              </View>
              <View
                className={`rounded-full px-3 py-1 ${
                  STATUS_COLORS[order.status].split(' ')[0]
                }`}>
                <Text
                  className={`text-xs font-bold ${
                    STATUS_COLORS[order.status].split(' ')[1]
                  }`}>
                  {order.status}
                </Text>
              </View>
            </View>

            {order.items.map((item, index) => (
              <View
                key={`${item.productId}-${index}`}
                className="mt-4 flex-row items-center border-t border-slate-100 pt-4">
                <View className="flex-1">
                  <Text numberOfLines={2} className="font-semibold text-slate-800">
                    {item.title}
                  </Text>
                  <Text className="mt-1 text-sm text-slate-500">
                    Qty {item.quantity} · GH₵{item.price.toFixed(2)}
                  </Text>
                </View>
                {order.status === 'Delivered' && (
                  <Pressable
                    onPress={() => setReviewItem(item)}
                    className="rounded-lg border border-rose-200 px-3 py-2">
                    <Text className="text-xs font-bold text-rose-600">
                      Review
                    </Text>
                  </Pressable>
                )}
              </View>
            ))}

            <View className="mt-4 flex-row justify-between border-t border-slate-100 pt-4">
              <Text className="font-semibold text-slate-700">Total</Text>
              <Text className="font-black text-rose-600">
                GH₵{order.total.toFixed(2)}
              </Text>
            </View>
          </View>
        )}
      />

      <ReviewModal
        item={reviewItem}
        visible={reviewItem !== null}
        onClose={() => setReviewItem(null)}
      />
    </SafeAreaView>
  );
}

export default function OrdersScreen() {
  return (
    <ProtectedRoute>
      <OrdersContent />
    </ProtectedRoute>
  );
}
