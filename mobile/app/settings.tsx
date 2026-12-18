import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';

function SettingsContent() {
  const { user } = useAuth();

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-slate-50">
      <View className="px-5 pt-6">
        <Text className="text-2xl font-black text-slate-900">Settings</Text>
        <View className="mt-5 rounded-2xl bg-white p-5">
          <View className="flex-row items-center">
            <Ionicons name="person-circle-outline" size={28} color="#e11d48" />
            <View className="ml-3">
              <Text className="font-bold text-slate-800">
                {user?.displayName || 'Customer'}
              </Text>
              <Text className="mt-1 text-sm text-slate-500">
                {user?.email}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}

export default function SettingsScreen() {
  return (
    <ProtectedRoute>
      <SettingsContent />
    </ProtectedRoute>
  );
}
