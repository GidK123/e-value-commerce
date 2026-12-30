import { Pressable, ScrollView, Text, View } from 'react-native';

type CategoryPillsProps = {
  categories: readonly string[];
  selected: string;
  onSelect: (category: string) => void;
};

export function CategoryPills({
  categories,
  selected,
  onSelect,
}: CategoryPillsProps) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 8 }}>
      {categories.map((category) => {
        const active = category === selected;

        return (
          <Pressable
            key={category}
            onPress={() => onSelect(category)}
            className="mr-5 pb-2">
            <Text
              className={`text-sm ${active ? 'font-black text-black' : 'font-semibold text-slate-600'}`}>
              {category}
            </Text>
            {active && <View className="mt-1 h-[3px] rounded-full bg-black" />}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
