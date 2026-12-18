import { Ionicons } from '@expo/vector-icons';
import { TextInput, View } from 'react-native';

type SearchBarProps = {
  value: string;
  onChangeText: (text: string) => void;
};

export function SearchBar({ value, onChangeText }: SearchBarProps) {
  return (
    <View className="flex-row items-center rounded-full bg-slate-100 px-4 py-2.5">
      <Ionicons name="search" size={21} color="#64748b" />
      <TextInput
        className="ml-2 flex-1 text-[15px] text-slate-900"
        value={value}
        onChangeText={onChangeText}
        placeholder="Search products"
        placeholderTextColor="#94a3b8"
        returnKeyType="search"
        autoCapitalize="none"
      />
      {value.length > 0 && (
        <Ionicons
          name="close-circle"
          size={20}
          color="#94a3b8"
          onPress={() => onChangeText('')}
        />
      )}
    </View>
  );
}
