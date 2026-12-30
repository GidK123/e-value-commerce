import { Ionicons } from '@expo/vector-icons';
import { Pressable, TextInput, View } from 'react-native';

type SearchBarProps = {
  value: string;
  onChangeText: (text: string) => void;
};

export function SearchBar({ value, onChangeText }: SearchBarProps) {
  return (
    <View className="flex-row items-center px-3 py-2">
      <View className="flex-1 flex-row items-center rounded-full border-[1.5px] border-black bg-white px-4">
      <TextInput
        className="h-11 flex-1 text-[15px] text-slate-900"
        value={value}
        onChangeText={onChangeText}
        placeholder="Search products"
        placeholderTextColor="#94a3b8"
        returnKeyType="search"
        autoCapitalize="none"
      />
      <Pressable className="ml-1 h-12 w-12 items-center justify-center">
        <Ionicons name="camera-outline" size={20} color="#111827" />
      </Pressable>
      </View>
      <Pressable
        onPress={() => undefined}
        className="ml-2 h-12 w-12 items-center justify-center rounded-full bg-black">
        <Ionicons name="search" size={22} color="white" />
      </Pressable>
    </View>
  );
}
