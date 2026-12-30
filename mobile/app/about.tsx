import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function AboutScreen() {
  const router = useRouter();

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-slate-50">
      <View className="h-14 flex-row items-center border-b border-slate-100 bg-white px-3">
        <Pressable
          onPress={() => router.back()}
          className="h-12 w-12 items-center justify-center">
          <Ionicons name="chevron-back" size={24} color="#111827" />
        </Pressable>
        <Text className="flex-1 pr-12 text-center text-lg font-black text-slate-900">
          About this app
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <View className="rounded-2xl bg-white p-5">
          <View className="mb-4 h-16 w-16 items-center justify-center rounded-2xl bg-[#FFF5EE]">
            <Ionicons name="bag" size={34} color="#FB7701" />
          </View>

          <Text className="text-2xl font-black text-slate-900">
            MegStep — Trades & Imports. Shop Easy.
          </Text>
          <Text className="mt-3 text-sm leading-6 text-slate-600">
            MegStep is your all-in-one shopping app for quality products at great
            prices, delivered right to your door in Ghana.
          </Text>

          <Text className="mt-6 text-sm font-black text-slate-900">
            SHOP WITH EASE
          </Text>
          <Text className="mt-2 text-sm leading-6 text-slate-600">
            Browse products by category, search for what you need, and discover
            Flash Deals and daily promos. Every product has clear photos, prices,
            and stock info — no surprises at checkout.
          </Text>

          <Text className="mt-6 text-sm font-black text-slate-900">
            FAST & SECURE CHECKOUT
          </Text>
          <Text className="mt-2 text-sm leading-6 text-slate-600">
            Add to cart, save your delivery address, and pay securely with Paystack
            — Mobile Money, Bank Card, and Bank Transfer accepted. Your payment is
            verified instantly before your order is confirmed.
          </Text>

          <Text className="mt-6 text-sm font-black text-slate-900">
            TRACK YOUR ORDERS
          </Text>
          <Text className="mt-2 text-sm leading-6 text-slate-600">
            View all your orders in one place. See live status updates from
            Processing to Shipped to Delivered, and leave a review once your order
            arrives.
          </Text>

          <Text className="mt-6 text-sm font-black text-slate-900">
            WHY MEGSTEP?
          </Text>
          {[
            'Real products, real prices, real stock',
            'Secure login with Email or Google',
            'Save your addresses for faster checkout',
            'Wishlist to save items for later',
            'Secure Paystack payments',
            'Order history & tracking built-in',
          ].map((item) => (
            <View key={item} className="mt-2 flex-row">
              <Text className="mr-2 text-sm text-slate-600">•</Text>
              <Text className="flex-1 text-sm leading-5 text-slate-600">{item}</Text>
            </View>
          ))}

          <Text className="mt-6 text-sm font-bold leading-6 text-slate-800">
            Download MegStep today and start shopping smarter.
          </Text>
          <Text className="mt-3 text-sm leading-6 text-slate-600">
            Questions? Contact us at support@megstep.com
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
