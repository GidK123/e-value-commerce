import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

export default function AddressesScreen() {
  return (
    <ProtectedRoute>
      <SafeAreaView edges={['top']} className="flex-1 bg-slate-50">
        <View className="flex-1 items-center justify-center px-8">
          <Ionicons name="location-outline" size={48} color="#94a3b8" />
          <Text className="mt-4 text-xl font-black text-slate-900">
            No saved addresses
          </Text>
        </View>
      </SafeAreaView>
    </ProtectedRoute>
  );
}
