import { Ionicons } from '@expo/vector-icons';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CATEGORIES } from '@/constants/homeData';

export default function CategoriesScreen() {
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-slate-50">
      <ScrollView contentContainerStyle={{ padding: 16 }}>
        <Text className="text-2xl font-black text-slate-900">Categories</Text>
        <Text className="mt-1 text-sm text-slate-500">
          Browse the full shopping collection
        </Text>
        <View className="mt-5 flex-row flex-wrap gap-3">
          {CATEGORIES.slice(1).map((category, index) => (
            <View
              key={category}
              className="w-[48%] items-center rounded-2xl bg-white p-5">
              <View className="h-14 w-14 items-center justify-center rounded-full bg-rose-50">
                <Ionicons
                  name={index % 2 === 0 ? 'sparkles-outline' : 'cube-outline'}
                  size={28}
                  color="#e11d48"
                />
              </View>
              <Text className="mt-3 font-bold text-slate-800">{category}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
