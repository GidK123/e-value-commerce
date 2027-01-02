import { Ionicons } from '@expo/vector-icons';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CategoryPills } from '@/components/home/CategoryPills';
import { FlashDealTimer } from '@/components/home/FlashDealTimer';
import { HeroBanner } from '@/components/home/HeroBanner';
import { ProductGrid } from '@/components/home/ProductGrid';
import { SearchBar } from '@/components/home/SearchBar';
import { CATEGORIES, PROMOS } from '@/constants/homeData';

import type { Product } from '../../../shared/types';

export default function HomeScreen() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [catalogFilter, setCatalogFilter] = useState('All');
  const [firestoreProducts, setFirestoreProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const flashEndAt = useMemo(
    () => new Date(Date.now() + 6 * 60 * 60 * 1000),
    [],
  );

  useEffect(
    () => {
      let cancelled = false;

      async function loadProducts() {
        try {
          const apiUrl = process.env.EXPO_PUBLIC_API_URL;
          if (!apiUrl) {
            throw new Error('API configuration is incomplete.');
          }

          const response = await fetch(`${apiUrl}/api/products`);
          if (!response.ok) {
            throw new Error(`Unable to load products (${response.status}).`);
          }

          const products = (await response.json()) as Product[];
          if (!cancelled) {
            setFirestoreProducts(products);
          }
        } catch {
          if (!cancelled) {
            setFirestoreProducts([]);
          }
        } finally {
          if (!cancelled) {
            setLoading(false);
          }
        }
      }

      void loadProducts();

      return () => {
        cancelled = true;
      };
    },
    [],
  );

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return firestoreProducts.filter((product) => {
      const matchesCategory =
        category === 'All' || product.category === category;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        product.title.toLowerCase().includes(normalizedQuery);
      const matchesCatalogFilter =
        catalogFilter === 'All' ||
        (catalogFilter === 'Deals' && product.isFlashDeal) ||
        (catalogFilter === '5-Star Rated' && product.rating >= 5) ||
        (catalogFilter === 'Best-Selling' && product.soldCount >= 50);

      return matchesCategory && matchesQuery && matchesCatalogFilter;
    });
  }, [catalogFilter, category, firestoreProducts, query]);

  const header = (
    <>
      <View className="mx-3 mt-2 flex-row rounded-xl bg-[#FFF5EE] py-3">
        <View className="flex-1 flex-row items-center justify-center border-r border-orange-200">
          <Ionicons name="checkmark-circle" size={17} color="#138808" />
          <Text className="ml-1 text-xs font-bold text-slate-800">Free shipping</Text>
        </View>
        <View className="flex-1 flex-row items-center justify-center">
          <Ionicons name="checkmark-circle" size={17} color="#138808" />
          <Text className="ml-1 text-xs font-bold text-slate-800">Return within 90d</Text>
        </View>
      </View>
      <View className="mx-3 mt-2 flex-row items-center rounded-xl bg-[#138808] px-4 py-3">
        <Ionicons name="shield-checkmark" size={22} color="white" />
        <Text className="ml-2 flex-1 font-bold text-white">Safe payments</Text>
        <Ionicons name="chevron-forward" size={18} color="white" />
      </View>
      <CategoryPills
        categories={CATEGORIES}
        selected={category}
        onSelect={setCategory}
      />
      <View className="mx-3 mt-2 flex-row gap-2">
        {[
          ['Checkout now to save more!', '-44% OFF'],
          ['Keep shopping for', 'GH₵27.19'],
        ].map(([title, badge], index) => (
          <View key={title} className="flex-1 rounded-xl bg-[#FFF7F2] p-3">
            <Text numberOfLines={1} className="text-sm font-black text-slate-900">{title}</Text>
            <View className="mt-3 h-20 items-center justify-center rounded-xl bg-white">
              {firestoreProducts[index]?.images?.[0] || firestoreProducts[index]?.imageUrl ? (
                <Image source={{ uri: firestoreProducts[index].images?.[0] ?? firestoreProducts[index].imageUrl }} className="h-20 w-full rounded-xl" resizeMode="cover" />
              ) : (
                <Ionicons name="bag-outline" size={42} color="#FB7701" />
              )}
            </View>
            <View className="mt-2 self-start rounded-full bg-slate-900 px-3 py-1">
              <Text className="text-xs font-bold text-white">{badge}</Text>
            </View>
          </View>
        ))}
      </View>
      <View className="mx-3 mt-3 flex-row gap-2">
        {[
          ['Clearance deals', 'ONLY 1 LEFT', '#C82027'],
          ['Lightning deals', 'ONLY 1 LEFT', '#FB7701'],
        ].map(([title, badge, color]) => (
          <View key={title} className="flex-1 rounded-xl bg-[#FFF7F2] p-3">
            <Text className="font-black text-slate-900">{title} {'>'}</Text>
            <View className="mt-3 h-28 items-center justify-center rounded-xl bg-white">
              <Ionicons name={title.startsWith('Clearance') ? 'flame' : 'flash'} size={52} color={color} />
              <View className="absolute bottom-2 rounded-full bg-slate-900 px-2 py-1">
                <Text className="text-[10px] font-bold text-white">{badge}</Text>
              </View>
            </View>
            <Text className="mt-2 text-lg font-black" style={{ color }}>GH₵224.65</Text>
            <Text className="text-xs text-slate-400 line-through">GH₵520.00</Text>
          </View>
        ))}
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 12, paddingVertical: 12 }}>
        {['All', 'Deals', '5-Star Rated', 'Best-Selling'].map((filter) => (
          <Pressable
            key={filter}
            onPress={() => setCatalogFilter(filter)}
            className={`min-h-[44px] rounded-full border px-4 items-center justify-center ${catalogFilter === filter ? 'border-[#FB7701] bg-[#FFF5EE]' : 'border-slate-200 bg-white'}`}>
            <Text className={`text-xs font-bold ${catalogFilter === filter ? 'text-[#FB7701]' : 'text-slate-700'}`}>{filter}</Text>
          </Pressable>
        ))}
      </ScrollView>
    </>
  );

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-slate-50">
      <View className="bg-white px-3 pb-2">
        <SearchBar value={query} onChangeText={setQuery} />
      </View>
      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator size="large" color="#e11d48" />
        </View>
      ) : (
        <ProductGrid
          products={filteredProducts}
          header={header}
          emptyMessage="No products yet - add one in Admin"
        />
      )}
    </SafeAreaView>
  );
}
