import { Pressable, ScrollView, Text } from 'react-native';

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
      contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 10 }}>
      {categories.map((category) => {
        const active = category === selected;

        return (
          <Pressable
            key={category}
            onPress={() => onSelect(category)}
            className={`mr-2 rounded-full px-4 py-2 ${
              active ? 'bg-rose-600' : 'bg-slate-100'
            }`}>
            <Text
              className={`text-sm font-semibold ${
                active ? 'text-white' : 'text-slate-700'
              }`}>
              {category}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
