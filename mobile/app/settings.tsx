import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';

function SettingsContent() {
  const { user } = useAuth();
  const router = useRouter();

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-slate-50">
      <View className="h-14 flex-row items-center border-b border-slate-100 bg-white px-3">
        <Pressable onPress={() => router.back()} className="h-12 w-12 items-center justify-center">
          <Ionicons name="chevron-back" size={24} color="#111827" />
        </Pressable>
        <Text className="flex-1 pr-9 text-center text-lg font-black text-slate-900">Settings</Text>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
        <View className="mx-4 mt-4 rounded-2xl bg-white p-4">
          <Text className="text-lg font-black text-[#138808]">Your account is protected</Text>
          <Text className="mt-1 text-sm text-slate-500">{user?.displayName || 'Customer'} · {user?.email}</Text>
          <View className="mt-4 flex-row flex-wrap">
            {[
              ['Account security', 'shield-checkmark'],
              ['Privacy', 'eye-off-outline'],
              ['Permissions', 'key-outline'],
              ['Safety center', 'medical-outline'],
            ].map(([label, icon]) => (
              <View key={label} className="mb-2 w-1/2 px-1">
                <View className="h-24 rounded-xl border border-slate-200 p-3">
                  <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={24} color="#138808" />
                  <Text className="mt-3 text-sm font-bold text-slate-800">{label}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>
        {[
          ['Your payment methods', 'card-outline'],
          ['Country & region', 'location-outline'],
          ['Language', 'language-outline'],
          ['Currency', 'cash-outline'],
          ['Notifications', 'notifications-outline'],
          ['Accessibility', 'accessibility-outline'],
          ['About this app', 'information-circle-outline'],
          ['Legal terms & policies', 'document-text-outline'],
          ['Share this app', 'share-social-outline'],
          ['Switch accounts', 'people-outline'],
          ['Sign out', 'log-out-outline'],
        ].map(([label, icon], index) => (
          <Pressable
            key={label}
            onPress={() => {
              if (label === 'About this app') {
                router.push('/about' as Href);
              } else if (label === 'Your payment methods') {
                router.push('/payment-methods' as Href);
              }
            }}
            className={`min-h-[56px] ${index === 0 ? 'mt-3' : ''} flex-row items-center justify-between border-b border-[#F2F2F2] bg-white px-4 py-2`}>
            <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={21} color="#334155" />
            <Text className="ml-3 flex-1 font-semibold text-slate-800">{label}</Text>
            {label === 'About this app' && <View className="mr-2 h-2 w-2 rounded-full bg-[#FB7701]" />}
            {['Country & region', 'Language', 'Currency'].includes(label) && (
              <Text className="mr-2 text-sm text-slate-500">{label === 'Country & region' ? 'GH' : label === 'Language' ? 'English' : 'GHS'}</Text>
            )}
            <Ionicons name="chevron-forward" size={18} color="#94a3b8" />
          </Pressable>
        ))}
      </ScrollView>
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
