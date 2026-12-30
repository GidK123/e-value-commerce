import { Ionicons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { signOut } from 'firebase/auth';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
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
      <ScrollView contentContainerStyle={{ paddingBottom: 30 }}>
      <View className="bg-white px-4 pb-4 pt-5">
        <View className="flex-row items-center">
          <View className="h-16 w-16 items-center justify-center rounded-full bg-[#FFF5EE]">
            <Ionicons name="person" size={34} color="#FB7701" />
          </View>
          <View className="ml-3 flex-1">
            <Text className="text-xl font-black text-slate-900">{user.displayName || 'Customer'}</Text>
            <Text className="mt-1 text-xs text-slate-500">{user.email}</Text>
          </View>
          <Pressable className="mr-1 h-12 w-12 items-center justify-center rounded-full border border-slate-200">
            <Ionicons name="headset-outline" size={21} color="#111827" />
          </Pressable>
          <Pressable onPress={() => router.push('/settings')} className="relative h-12 w-12 items-center justify-center rounded-full border border-slate-200">
            <Ionicons name="settings-outline" size={21} color="#111827" />
            <View className="absolute right-1 top-1 h-2 w-2 rounded-full bg-[#FB7701]" />
          </Pressable>
          {role === 'admin' && (
            <Pressable
              accessibilityLabel="Open Admin Dashboard"
              onPress={() => router.push('/admin')}
              className="ml-1 h-12 w-12 items-center justify-center rounded-full bg-[#FFF5EE] border border-[#FB7701]">
              <Ionicons name="shield-outline" size={21} color="#FB7701" />
            </Pressable>
          )}
        </View>
        <View className="mt-5 flex-row rounded-xl bg-[#FFF5EE] py-4">
          <View className="flex-1 items-center border-r border-slate-200">
            <Text className="text-lg font-black text-slate-900">GH₵0.00</Text>
            <Text className="mt-1 text-xs text-slate-500">Credit balance</Text>
          </View>
          <View className="flex-1 items-center">
            <Text className="text-lg font-black text-slate-900">2</Text>
            <Text className="mt-1 text-xs text-slate-500">Coupons & offers</Text>
          </View>
        </View>
      </View>

        <View className="mt-3 bg-white">
          {([
            { label: 'Your orders', icon: 'receipt-outline', route: '/(tabs)/orders' },
            { label: 'Messages', icon: 'chatbubble-outline', route: '/settings' },
            { label: 'Reviews', icon: 'star-outline', route: '/addresses' },
          ] as { label: string; icon: string; route: Href }[]).map((item) => (
            <Pressable
              key={item.label}
              onPress={() => router.push(item.route)}
              className="min-h-[56px] flex-row items-center justify-between border-b border-slate-100 px-4 py-2">
              <Ionicons name={item.icon as keyof typeof Ionicons.glyphMap} size={22} color="#334155" />
              <Text className="ml-3 flex-1 font-semibold text-slate-800">{item.label}</Text>
              {item.label === 'Messages' && <View className="mr-2 rounded-full bg-[#C82027] px-2 py-0.5"><Text className="text-[10px] font-bold text-white">3</Text></View>}
              <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
            </Pressable>
          ))}
        </View>

        <View className="mt-3 flex-row bg-white py-4">
          {[
            ['History', 'time-outline'],
            ['Play & Earn', 'game-controller-outline'],
            ['Addresses', 'location-outline'],
            ['Following', 'heart-outline'],
          ].map(([label, icon]) => (
            <Pressable key={label} onPress={() => label === 'Addresses' && router.push('/addresses')} className="min-h-[48px] flex-1 items-center justify-center">
              <View className="h-12 w-12 items-center justify-center rounded-full bg-[#FFF5EE]">
                <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={21} color="#FB7701" />
              </View>
              <Text className="mt-2 text-[10px] font-semibold text-slate-700">{label}</Text>
            </Pressable>
          ))}
        </View>
        <View className="mt-3 bg-white px-3 py-4">
          <Text className="mb-3 text-base font-black text-slate-900">Recommended for you</Text>
          <View className="flex-row flex-wrap">
            {Array.from({ length: 4 }).map((_, index) => (
              <View key={index} className="mb-3 w-1/2 px-1.5">
                <View className="rounded-xl border border-slate-100 p-2">
                  <View className="h-32 items-center justify-center rounded-lg bg-[#FFF7F2]">
                    <Ionicons name="bag-outline" size={42} color="#FB7701" />
                  </View>
                  <View className="mt-2 flex-row items-center">
                    <Ionicons name="star" size={12} color="#F59E0B" />
                    <Text className="ml-1 text-[10px] text-slate-500">4.8 · 2.5K+ sold</Text>
                  </View>
                  <View className="mt-2 flex-row items-center justify-between">
                    <Text className="font-black text-[#C82027]">GH₵43.71</Text>
                    <Pressable className="h-12 w-12 items-center justify-center rounded-full border border-[#FB7701] bg-[#FFF1E6]">
                      <Ionicons name="add" size={18} color="#138808" />
                    </Pressable>
                  </View>
                </View>
              </View>
            ))}
          </View>
        </View>
        <Pressable
          onPress={() => signOut(auth)}
          className="mx-4 mt-5 min-h-[48px] items-center justify-center rounded-xl border border-slate-200 bg-white px-4">
          <Text className="font-bold text-[#C82027]">Sign Out</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}
