import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { EmptyState, ScreenHeader, SectionCard } from '@/components/ui/Primitives';

export default function AddressesScreen() {
  const router = useRouter();
  return (
    <ProtectedRoute>
      <SafeAreaView edges={['top']} className="flex-1 bg-[#F5F6F8]">
        <ScreenHeader title="Addresses" onBack={() => router.back()} />
        <View className="flex-1 px-4 pt-4">
          <SectionCard>
            <EmptyState
              title="No saved addresses"
              subtitle="Add an address when you check out."
              icon="location-outline"
            />
          </SectionCard>
        </View>
      </SafeAreaView>
    </ProtectedRoute>
  );
}
