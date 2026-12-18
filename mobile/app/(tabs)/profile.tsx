import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { signOut } from 'firebase/auth';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/contexts/AuthContext';
import { auth } from '@/lib/firebase';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, loading, role } = useAuth();

  if (loading) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-slate-50">
        <ActivityIndicator size="large" color="#e11d48" />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView edges={['top']} className="flex-1 bg-slate-50">
        <View className="flex-1 items-center justify-center px-8">
          <View className="h-20 w-20 items-center justify-center rounded-full bg-rose-100">
            <Ionicons name="person" size={38} color="#e11d48" />
          </View>
          <Text className="mt-5 text-xl font-black text-slate-900">
            Welcome
          </Text>
          <Text className="mt-2 text-center text-sm text-slate-500">
            Sign in to manage your account and orders.
          </Text>
          <Pressable
            onPress={() => router.push('/auth')}
            className="mt-5 rounded-xl bg-rose-600 px-8 py-4">
            <Text className="font-bold text-white">Sign In</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-slate-50">
      <View className="px-5 pt-6">
        <View className="items-center rounded-2xl bg-white p-6">
          <View className="h-20 w-20 items-center justify-center rounded-full bg-rose-100">
            <Ionicons name="person" size={38} color="#e11d48" />
          </View>
          <Text className="mt-4 text-xl font-black text-slate-900">
            {user.displayName || 'Customer'}
          </Text>
          <Text className="mt-1 text-sm text-slate-500">{user.email}</Text>
        </View>

        <View className="mt-4 rounded-2xl bg-white">
          {[
            { label: 'Settings', icon: 'settings-outline', route: '/settings' },
            { label: 'Wishlist', icon: 'heart-outline', route: '/wishlist' },
            {
              label: 'Saved Addresses',
              icon: 'location-outline',
              route: '/addresses',
            },
          ].map((item) => (
            <Pressable
              key={item.label}
              onPress={() => router.push(item.route)}
              className="flex-row items-center border-b border-slate-100 px-4 py-4">
              <Ionicons
                name={item.icon as keyof typeof Ionicons.glyphMap}
                size={22}
                color="#e11d48"
              />
              <Text className="ml-3 flex-1 font-semibold text-slate-800">
                {item.label}
              </Text>
              <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
            </Pressable>
          ))}
          {role === 'admin' && (
            <Pressable
              onPress={() => router.push('/admin')}
              className="flex-row items-center px-4 py-4">
              <Ionicons name="shield-outline" size={22} color="#e11d48" />
              <Text className="ml-3 flex-1 font-semibold text-slate-800">
                Admin Panel
              </Text>
              <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
            </Pressable>
          )}
        </View>

        <Pressable
          onPress={() => signOut(auth)}
          className="mt-5 items-center rounded-xl border border-rose-200 bg-white py-4">
          <Text className="font-bold text-rose-600">Sign Out</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
