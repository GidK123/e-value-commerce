import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import type { ReactElement } from 'react';
import {
  Alert,
  FlatList,
  Image,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Product } from '../../shared/types';
import { useCartStore } from '@/store/cartStore';

type ProductGridProps = {
  products: Product[];
  header: ReactElement;
  emptyMessage?: string;
};

export function ProductGrid({
  products,
  header,
  emptyMessage = 'No products found',
}: ProductGridProps) {
  const { width } = useWindowDimensions();
  const cardWidth = (width - 34) / 2;
  const insets = useSafeAreaInsets();
  const addItem = useCartStore((state) => state.addItem);
  const router = useRouter();

  return (
    <FlatList
      data={products}
      keyExtractor={(item) => item.id}
      numColumns={2}
      ListHeaderComponent={header}
      showsVerticalScrollIndicator={false}
      columnWrapperStyle={{ gap: 10, paddingHorizontal: 12 }}
      contentContainerStyle={{ paddingBottom: 112 + insets.bottom }}
      removeClippedSubviews
      ListEmptyComponent={
        <View className="items-center px-6 py-16">
          <Ionicons name="search-outline" size={42} color="#94a3b8" />
          <Text className="mt-3 text-base font-semibold text-slate-700">
            {emptyMessage}
          </Text>
        </View>
      }
      renderItem={({ item }) => (
        <Pressable
          onPress={() =>
            router.push({
              pathname: '/product/[id]',
              params: { id: item.id },
            })
          }
          className="mb-3 overflow-hidden rounded-2xl bg-white"
          style={{ width: cardWidth, borderWidth: 1, borderColor: '#E8EDF3' }}>
          {item.images?.[0] || item.imageUrl ? (
            <Image
              source={{ uri: item.images?.[0] ?? item.imageUrl }}
              resizeMode="cover"
              style={{ width: cardWidth, height: cardWidth }}
            />
          ) : (
            <View
              className="items-center justify-center bg-slate-100"
              style={{ width: cardWidth, height: cardWidth }}>
              <Ionicons name="image-outline" size={42} color="#94a3b8" />
            </View>
          )}
          <View className="absolute left-2 top-2 rounded-full bg-rose-600 px-2 py-1">
            <Text className="text-xs font-bold text-white">
              -{item.discountPercent}%
            </Text>
          </View>
          <View className="p-3">
            <Text numberOfLines={2} className="text-sm font-medium text-slate-800">
              {item.title}
            </Text>
            <View className="mt-2 flex-row items-end justify-between">
              <View>
                <Text className="text-lg font-black text-[#C82027]">
                  GH₵{item.price.toFixed(2)}
                </Text>
                <Text className="text-xs text-slate-400 line-through">
                  GH₵{item.originalPrice.toFixed(2)}
                </Text>
              </View>
              <Pressable
                accessibilityLabel={`Add ${item.title} to cart`}
                onPress={() => {
                  addItem({
                    productId: item.id,
                    title: item.title,
                    image: item.images?.[0] ?? item.imageUrl ?? '',
                    price: item.price,
                  });
                  Alert.alert('Added to cart', `${item.title} was added.`);
                }}
                className="h-12 w-12 items-center justify-center rounded-full border border-[#FB7701] bg-[#FFF1E6]">
                <Ionicons name="add" size={22} color="#FB7701" />
              </Pressable>
            </View>
            <View className="mt-2 flex-row items-center justify-between">
              <View className="flex-row items-center">
                <Ionicons name="star" size={13} color="#f59e0b" />
                <Text className="ml-1 text-xs font-semibold text-slate-600">
                  {item.rating}
                </Text>
              </View>
              <Text className="text-xs text-slate-500">
                {item.soldCount.toLocaleString()} sold
              </Text>
            </View>
          </View>
        </Pressable>
      )}
    />
  );
}
