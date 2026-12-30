import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { useCartStore } from '@/store/cartStore';

function PaymentMethodsContent() {
  const router = useRouter();
  const hasSelectedItems = useCartStore((state) =>
    state.items.some((item) => item.selected),
  );

  const options = [
    {
      title: 'Card',
      subtitle: 'Visa, Mastercard and other debit or credit cards',
      icon: 'card-outline' as const,
    },
    {
      title: 'Mobile Money',
      subtitle: 'MTN MoMo, Telecel Cash and AirtelTigo Money',
      icon: 'phone-portrait-outline' as const,
    },
    {
      title: 'Bank Transfer',
      subtitle: 'Pay directly from your bank account',
      icon: 'business-outline' as const,
    },
  ];

  function continueToPayment() {
    router.push(hasSelectedItems ? '/checkout' : '/(tabs)/cart');
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-slate-50">
      <View className="h-14 flex-row items-center border-b border-slate-100 bg-white px-3">
        <Pressable
          onPress={() => router.back()}
          className="h-12 w-12 items-center justify-center">
          <Ionicons name="chevron-back" size={24} color="#111827" />
        </Pressable>
        <Text className="flex-1 pr-12 text-center text-lg font-black text-slate-900">
          Payment methods
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 32 }}>
        <View className="rounded-2xl border border-[#E7F1E7] bg-[#F8FFF8] p-4">
          <View className="flex-row items-center">
            <Ionicons name="shield-checkmark" size={24} color="#138808" />
            <Text className="ml-2 flex-1 font-bold text-slate-900">
              Secured by Paystack
            </Text>
          </View>
          <Text className="mt-2 text-sm leading-5 text-slate-600">
            Choose one of the available payment options when Paystack opens.
          </Text>
        </View>

        {options.map((option) => (
          <Pressable
            key={option.title}
            onPress={continueToPayment}
            className="mt-3 min-h-[72px] flex-row items-center rounded-2xl border border-slate-100 bg-white px-4 py-3">
            <View className="h-12 w-12 items-center justify-center rounded-full bg-[#FFF5EE]">
              <Ionicons name={option.icon} size={24} color="#FB7701" />
            </View>
            <View className="ml-3 flex-1">
              <Text className="font-black text-slate-900">{option.title}</Text>
              <Text className="mt-1 text-xs leading-4 text-slate-500">
                {option.subtitle}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#94a3b8" />
          </Pressable>
        ))}

        <Pressable
          onPress={continueToPayment}
          className="mt-5 min-h-[48px] items-center justify-center rounded-xl bg-[#FB7701] px-4 py-3">
          <Text className="font-bold text-white">
            {hasSelectedItems ? 'Continue to Paystack' : 'Go to Cart'}
          </Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

export default function PaymentMethodsScreen() {
  return (
    <ProtectedRoute>
      <PaymentMethodsContent />
    </ProtectedRoute>
  );
}
