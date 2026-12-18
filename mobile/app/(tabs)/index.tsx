import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CategoryPills } from '@/components/home/CategoryPills';
import { FlashDealTimer } from '@/components/home/FlashDealTimer';
import { HeroBanner } from '@/components/home/HeroBanner';
import { ProductGrid } from '@/components/home/ProductGrid';
import { SearchBar } from '@/components/home/SearchBar';
import { CATEGORIES, PRODUCTS, PROMOS } from '@/constants/homeData';

export default function HomeScreen() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const flashEndAt = useMemo(
    () => new Date(Date.now() + 6 * 60 * 60 * 1000),
    [],
  );

  const filteredProducts = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return PRODUCTS.filter((product) => {
      const matchesCategory =
        category === 'All' || product.category === category;
      const matchesQuery =
        normalizedQuery.length === 0 ||
        product.title.toLowerCase().includes(normalizedQuery);

      return matchesCategory && matchesQuery;
    });
  }, [category, query]);

  const header = (
    <>
      <View className="px-3 pt-2">
        <HeroBanner promos={PROMOS} />
      </View>
      <CategoryPills
        categories={CATEGORIES}
        selected={category}
        onSelect={setCategory}
      />
      <View className="flex-row items-center justify-between px-3 pb-3 pt-1">
        <Text className="text-xl font-black text-slate-900">Flash Deals</Text>
        <FlashDealTimer endsAt={flashEndAt} />
      </View>
    </>
  );

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-slate-50">
      <View className="bg-white px-3 pb-2">
        <SearchBar value={query} onChangeText={setQuery} />
      </View>
      <ProductGrid products={filteredProducts} header={header} />
    </SafeAreaView>
  );
}
