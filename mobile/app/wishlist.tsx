import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { EmptyState, ScreenHeader, SectionCard } from '@/components/ui/Primitives';

export default function WishlistScreen() {
  const router = useRouter();
  return (
    <ProtectedRoute>
      <SafeAreaView edges={['top']} className="flex-1 bg-[#F5F6F8]">
        <ScreenHeader title="Wishlist" onBack={() => router.back()} />
        <View className="flex-1 px-4 pt-4">
          <SectionCard>
            <EmptyState
              title="Your wishlist is empty"
              subtitle="Products you save will appear here."
              icon="heart-outline"
            />
          </SectionCard>
        </View>
      </SafeAreaView>
    </ProtectedRoute>
  );
}
