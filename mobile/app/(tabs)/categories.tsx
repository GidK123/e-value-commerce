import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CATEGORIES } from '@/constants/homeData';
import { ScreenHeader, SectionCard } from '@/components/ui/Primitives';

export default function CategoriesScreen() {
  const [active, setActive] = useState<string>(CATEGORIES[1]);
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-white">
      <ScreenHeader title="Categories" onBack={() => {}} action={<View />} />
      <View className="px-3 pb-2 pt-2">
        <View className="h-12 flex-row items-center rounded-full border border-[#E5E7EB] bg-white px-4">
          <Ionicons name="search" size={20} color="#111827" />
          <TextInput className="h-11 flex-1 px-3 text-slate-900" placeholder="Search categories" />
          <Ionicons name="camera-outline" size={20} color="#111827" />
        </View>
      </View>
      <View className="mx-3 mb-2 flex-row items-center rounded-lg bg-[#138808] px-3 py-2.5">
        <Ionicons name="shield-checkmark" size={19} color="white" />
        <Text className="ml-2 font-bold text-white">Safe payments</Text>
      </View>
      <View className="flex-1 flex-row">
        <ScrollView className="w-[28%] bg-[#F6F6F6]" showsVerticalScrollIndicator={false}>
          {CATEGORIES.slice(1).map((category) => {
            const isActive = category === active;
            return (
              <Pressable key={category} onPress={() => setActive(category)} className={`relative px-3 py-4 ${isActive ? 'bg-white' : ''}`}>
                {isActive && <View className="absolute bottom-2 left-0 top-2 w-1 rounded-r-full bg-[#FB7701]" />}
                <Text className={`text-xs ${isActive ? 'font-black text-black' : 'font-semibold text-slate-600'}`}>{category}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        <ScrollView className="w-[72%] bg-[#F5F6F8]" contentContainerStyle={{ padding: 10, paddingBottom: 100 }}>
          <Text className="mb-3 text-base font-black text-slate-900">{active}</Text>
          <View className="flex-row flex-wrap">
            {Array.from({ length: 12 }).map((_, index) => (
              <View key={index} className="mb-4 w-1/3 items-center px-1">
                <View className="relative h-20 w-20 items-center justify-center rounded-full border border-slate-100 bg-[#FFF7F2]">
                  {index < 3 && <View className="absolute -right-1 top-0 rotate-6 rounded-full bg-[#FB7701] px-1.5 py-0.5"><Text className="text-[8px] font-black text-white">HOT</Text></View>}
                  <Ionicons name={index % 2 === 0 ? 'shirt-outline' : 'cube-outline'} size={32} color="#111827" />
                </View>
                <Text numberOfLines={2} className="mt-2 text-center text-[11px] font-semibold text-slate-700">{active} pick {index + 1}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
