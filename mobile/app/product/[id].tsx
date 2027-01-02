import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FlashDealTimer } from '@/components/home/FlashDealTimer';
import { useCartStore } from '@/store/cartStore';

import type { Product } from '../../../shared/types';

const REVIEWS = [
  {
    id: 'review-1',
    name: 'Maya',
    rating: 5,
    comment: 'Exactly as described and arrived sooner than expected.',
  },
  {
    id: 'review-2',
    name: 'Jordan',
    rating: 4,
    comment: 'Great value for the price. The quality feels solid.',
  },
];

export default function ProductDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [imageIndex, setImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const addItem = useCartStore((state) => state.addItem);

  useEffect(() => {
    let cancelled = false;
    const id =
      typeof params.id === 'string'
        ? params.id
        : Array.isArray(params.id)
          ? params.id[0]
          : '';

    setLoading(true);
    setSelectedVariantId('');
    setImageIndex(0);
    setQuantity(1);

    async function loadProduct() {
      try {
        if (cancelled) {
          return;
        }

        const apiUrl = process.env.EXPO_PUBLIC_API_URL;
        if (!apiUrl) {
          throw new Error('API configuration is incomplete.');
        }

        const response = await fetch(`${apiUrl}/api/products`);
        if (!response.ok) {
          throw new Error(`Unable to load products (${response.status}).`);
        }

        const products = (await response.json()) as Product[];
        setProduct(products.find((item) => item.id === id) ?? null);
      } catch {
        if (!cancelled) {
          setProduct(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadProduct();

    return () => {
      cancelled = true;
    };
  }, [params.id]);

  useEffect(() => {
    if (product && !selectedVariantId) {
      setSelectedVariantId(product.variants[0]?.id ?? '');
    }
  }, [product, selectedVariantId]);

  if (loading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-slate-50">
        <ActivityIndicator size="large" color="#e11d48" />
        <Text className="mt-3 text-sm text-slate-500">Loading product...</Text>
      </SafeAreaView>
    );
  }

  if (!product) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-slate-50">
        <Text className="text-base font-semibold text-slate-700">
          Product not found
        </Text>
      </SafeAreaView>
    );
  }

  const currentProduct = product;
  const productImages =
    currentProduct.images?.length
      ? currentProduct.images
      : currentProduct.imageUrl
        ? [currentProduct.imageUrl]
        : [];
  const selectedVariant = product.variants.find(
    (variant) => variant.id === selectedVariantId,
  );

  async function addToCart() {
    for (let index = 0; index < quantity; index += 1) {
      addItem({
        productId: currentProduct.id,
        title: currentProduct.title,
        image: currentProduct.images?.[0] ?? currentProduct.imageUrl ?? '',
        price: currentProduct.price,
        variant: selectedVariant,
      });
    }
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    Alert.alert('Added to cart', `${currentProduct.title} was added.`);
  }

  async function buyNow() {
    await addToCart();
    router.push('/(tabs)/cart');
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-slate-50">
      <View className="h-12 flex-row items-center px-3">
        <Pressable
          onPress={() => router.back()}
          className="h-12 w-12 items-center justify-center rounded-full bg-white">
          <Ionicons name="chevron-back" size={24} color="#0f172a" />
        </Pressable>
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 112 }}
        showsVerticalScrollIndicator={false}>
        <FlatList
          data={productImages.length ? productImages : [null]}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          keyExtractor={(uri, index) => uri ?? `placeholder-${index}`}
          onMomentumScrollEnd={(event) => {
            setImageIndex(
              Math.round(event.nativeEvent.contentOffset.x / width),
            );
          }}
          renderItem={({ item }) =>
            item ? (
              <Image
                source={{ uri: item }}
                resizeMode="cover"
                style={{ width, height: width }}
              />
            ) : (
              <View
                className="items-center justify-center bg-slate-100"
                style={{ width, height: width }}>
                <Ionicons name="image-outline" size={64} color="#94a3b8" />
              </View>
            )
          }
        />
        <View className="absolute left-0 right-0 top-[calc(100%-40px)] flex-row justify-center">
          {productImages.map((uri, index) => (
            <View
              key={uri}
              className={`mx-1 h-2 rounded-full ${
                imageIndex === index ? 'w-6 bg-rose-600' : 'w-2 bg-slate-300'
              }`}
            />
          ))}
        </View>

        <View className="mt-3 rounded-2xl border border-slate-200 bg-white px-4 py-5">
          <View className="flex-row items-center justify-between">
            <View className="rounded-full bg-rose-50 px-3 py-1">
              <Text className="text-xs font-bold text-rose-600">
                -{product.discountPercent}% FLASH DEAL
              </Text>
            </View>
            {product.isFlashDeal ? (
              <FlashDealTimer endsAt={product.flashDealEndsAt} />
            ) : null}
          </View>
          <Text className="mt-4 text-xl font-black text-slate-900">
            {product.title}
          </Text>
          <View className="mt-3 flex-row items-end">
            <Text className="text-3xl font-black text-rose-600">
              GH₵{product.price.toFixed(2)}
            </Text>
            <Text className="mb-1 ml-2 text-sm text-slate-400 line-through">
              GH₵{product.originalPrice.toFixed(2)}
            </Text>
          </View>
          <View className="mt-3 flex-row items-center">
            <Ionicons name="star" size={16} color="#f59e0b" />
            <Text className="ml-1 text-sm font-bold text-slate-700">
              {product.rating} ({product.reviewCount} reviews)
            </Text>
            <Text className="ml-3 text-sm text-slate-500">
              {product.soldCount.toLocaleString()} sold
            </Text>
          </View>
        </View>

        <View className="mt-3 rounded-2xl border border-slate-200 bg-white px-4 py-5">
          <Text className="text-base font-bold text-slate-900">Choose variant</Text>
          <View className="mt-3 flex-row flex-wrap gap-2">
            {product.variants.map((variant) => {
              const active = variant.id === selectedVariantId;

              return (
                <Pressable
                  key={variant.id}
                  onPress={() => {
                    setSelectedVariantId(variant.id);
                    Haptics.selectionAsync();
                  }}
                  className={`rounded-xl border px-4 py-3 ${
                    active
                      ? 'border-rose-600 bg-rose-50'
                      : 'border-slate-200 bg-white'
                  }`}>
                  <Text
                    className={`text-sm font-semibold ${
                      active ? 'text-rose-600' : 'text-slate-700'
                    }`}>
                    {variant.label}: {variant.value}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className="mt-3 rounded-2xl border border-slate-200 bg-white px-4 py-5">
          <Text className="text-base font-bold text-slate-900">
            Shipping & returns
          </Text>
          <View className="mt-3 flex-row items-center">
            <Ionicons name="car-outline" size={22} color="#e11d48" />
            <View className="ml-3">
              <Text className="font-semibold text-slate-800">
                Free shipping over GH₵50
              </Text>
              <Text className="mt-1 text-sm text-slate-500">
                Estimated delivery in 4-7 business days
              </Text>
            </View>
          </View>
        </View>

        <View className="mt-3 rounded-2xl border border-slate-200 bg-white px-4 py-5">
          <Text className="text-base font-bold text-slate-900">Seller</Text>
          <View className="mt-3 flex-row items-center">
            <View className="h-12 w-12 items-center justify-center rounded-full bg-rose-100">
              <Ionicons name="storefront" size={24} color="#e11d48" />
            </View>
            <View className="ml-3 flex-1">
              <Text className="font-bold text-slate-800">Top Rated Store</Text>
              <Text className="mt-1 text-sm text-slate-500">
                98% positive feedback
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={22} color="#94a3b8" />
          </View>
        </View>

        <View className="mt-3 rounded-2xl border border-slate-200 bg-white px-4 py-5">
          <Text className="text-base font-bold text-slate-900">
            Recent reviews
          </Text>
          {REVIEWS.map((review) => (
            <View key={review.id} className="mt-4 border-t border-slate-100 pt-4">
              <View className="flex-row items-center justify-between">
                <Text className="font-semibold text-slate-800">{review.name}</Text>
                <Text className="text-sm text-amber-500">
                  {'★'.repeat(review.rating)}
                </Text>
              </View>
              <Text className="mt-2 text-sm leading-5 text-slate-600">
                {review.comment}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>

      <View className="flex-row items-center gap-3 border-t border-slate-200 bg-white px-4 py-3">
        <View className="h-12 flex-row items-center rounded-xl border border-slate-200 bg-white">
          <Pressable
            accessibilityLabel="Decrease quantity"
            onPress={() => setQuantity((current) => Math.max(1, current - 1))}
            className="h-12 w-11 items-center justify-center">
            <Ionicons name="remove" size={20} color="#334155" />
          </Pressable>
          <Text className="w-8 text-center text-sm font-black text-slate-900">
            {quantity}
          </Text>
          <Pressable
            accessibilityLabel="Increase quantity"
            onPress={() => setQuantity((current) => Math.min(currentProduct.stock || 99, current + 1))}
            className="h-12 w-11 items-center justify-center">
            <Ionicons name="add" size={20} color="#334155" />
          </Pressable>
        </View>
        <Pressable
          onPress={addToCart}
          className="h-12 flex-1 items-center justify-center rounded-xl bg-[#FB7701]">
          <Text className="font-bold text-white">Add to Cart</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
