import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { doc, getDoc } from 'firebase/firestore';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { auth, db } from '@/lib/firebase';
import {
  EmptyState,
  PrimaryButton,
  ScreenHeader,
  SectionCard,
} from '@/components/ui/Primitives';

type Message = {
  id: string;
  text: string;
  senderRole: 'admin' | 'customer';
  recipientName?: string;
};

function MessagesContent() {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [supportEmail, setSupportEmail] = useState('support@megstep.com');
  const [supportPhone, setSupportPhone] = useState('');
  const [supportWhatsApp, setSupportWhatsApp] = useState('');

  async function loadMessages() {
    try {
      setLoading(true);
      setError('');
      const apiUrl = process.env.EXPO_PUBLIC_API_URL;
      if (!apiUrl) throw new Error('API configuration is incomplete.');
      if (!auth.currentUser) throw new Error('Sign in again.');
      const token = await auth.currentUser.getIdToken(true);
      const response = await fetch(`${apiUrl}/api/messages`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const payload = await response.json() as { messages?: Message[]; error?: string };
      if (!response.ok) throw new Error(payload.error || 'Messages could not be loaded.');
      setMessages(Array.isArray(payload.messages) ? payload.messages : []);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Messages could not be loaded.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadMessages();
    getDoc(doc(db, 'storeSettings', 'main'))
      .then((snapshot) => {
        const data = snapshot.data();
        setSupportEmail(typeof data?.supportEmail === 'string' ? data.supportEmail : 'support@megstep.com');
        setSupportPhone(typeof data?.supportPhone === 'string' ? data.supportPhone : '');
        setSupportWhatsApp(typeof data?.supportWhatsApp === 'string' ? data.supportWhatsApp : '');
      })
      .catch(() => {});
  }, []);

  async function sendMessage() {
    const trimmed = text.trim();
    if (!trimmed) return;

    try {
      setSending(true);
      setError('');
      const apiUrl = process.env.EXPO_PUBLIC_API_URL;
      if (!apiUrl) throw new Error('API configuration is incomplete.');
      if (!auth.currentUser) throw new Error('Sign in again.');
      const token = await auth.currentUser.getIdToken(true);
      const response = await fetch(`${apiUrl}/api/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text: trimmed }),
      });
      const payload = await response.json() as { error?: string };
      if (!response.ok) throw new Error(payload.error || 'Message could not be sent.');
      setText('');
      await loadMessages();
    } catch (sendError) {
      setError(sendError instanceof Error ? sendError.message : 'Message could not be sent.');
    } finally {
      setSending(false);
    }
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-[#F5F6F8]">
      <ScreenHeader title="Messages & Support" onBack={() => router.back()} />

      <SectionCard style={{ marginHorizontal: 16, marginTop: 12, padding: 16 }}>
        <View className="flex-row items-center">
          <View className="h-12 w-12 items-center justify-center rounded-full bg-[#FFF5EE]">
            <Ionicons name="headset-outline" size={24} color="#FB7701" />
          </View>
          <View className="ml-3 flex-1">
            <Text className="text-base font-black text-slate-900">MegStep Support</Text>
            <Text className="mt-1 text-xs text-slate-500">{supportEmail}</Text>
          </View>
        </View>
        <View className="mt-3 flex-row gap-2">
          {supportPhone ? (
            <Pressable
              onPress={() => Linking.openURL(`tel:${supportPhone}`)}
              className="h-11 flex-1 flex-row items-center justify-center rounded-xl border border-slate-200">
              <Ionicons name="call-outline" size={18} color="#138808" />
              <Text className="ml-2 text-xs font-bold text-slate-700">Call</Text>
            </Pressable>
          ) : null}
          {supportWhatsApp ? (
            <Pressable
              onPress={() => Linking.openURL(`https://wa.me/${supportWhatsApp.replace(/\D/g, '')}`)}
              className="h-11 flex-1 flex-row items-center justify-center rounded-xl border border-slate-200">
              <Ionicons name="logo-whatsapp" size={18} color="#138808" />
              <Text className="ml-2 text-xs font-bold text-slate-700">WhatsApp</Text>
            </Pressable>
          ) : null}
        </View>
      </SectionCard>

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#FB7701" />
        </View>
      ) : (
        <FlatList
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ flexGrow: 1, padding: 16, paddingBottom: 100 }}
          ListEmptyComponent={
            <SectionCard>
              <EmptyState title="No messages yet" subtitle="Send a message to customer support." icon="chatbubble-outline" />
            </SectionCard>
          }
          renderItem={({ item }) => (
            <SectionCard
              style={{
                marginBottom: 10,
                padding: 14,
                borderColor: item.senderRole === 'admin' ? '#FED7AA' : '#E5E7EB',
              }}>
              <View className="flex-row items-center justify-between">
                <Text className="text-xs font-black text-slate-700">
                  {item.senderRole === 'admin' ? 'MegStep Admin' : 'You'}
                </Text>
                {item.recipientName ? (
                  <Text className="text-[10px] text-slate-400">To {item.recipientName}</Text>
                ) : null}
              </View>
              <Text className="mt-2 text-sm leading-5 text-slate-800">{item.text}</Text>
            </SectionCard>
          )}
        />
      )}

      {error ? (
        <Text className="mx-4 mb-2 text-sm font-bold text-[#C82027]">{error}</Text>
      ) : null}

      <View className="flex-row gap-2 border-t border-slate-200 bg-white px-4 py-3">
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Type a message..."
          placeholderTextColor="#94A3B8"
          className="h-12 flex-1 rounded-xl border border-slate-200 px-4 text-slate-900"
        />
        <PrimaryButton
          label={sending ? 'Sending...' : 'Send'}
          disabled={sending}
          loading={sending}
          onPress={() => void sendMessage()}
          style={{ width: 92, height: 48, borderRadius: 12 }}
        />
      </View>
    </SafeAreaView>
  );
}

export default function MessagesScreen() {
  return (
    <ProtectedRoute>
      <MessagesContent />
    </ProtectedRoute>
  );
}
