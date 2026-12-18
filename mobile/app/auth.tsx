import { Ionicons } from '@expo/vector-icons';
import * as Google from 'expo-auth-session/providers/google';
import * as WebBrowser from 'expo-web-browser';
import { useRouter } from 'expo-router';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithEmailAndPassword,
  updateProfile,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/contexts/AuthContext';
import { auth, db } from '@/lib/firebase';

WebBrowser.maybeCompleteAuthSession();

async function ensureUserDocument(user: {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}) {
  const userReference = doc(db, 'users', user.uid);
  const snapshot = await getDoc(userReference);

  if (!snapshot.exists()) {
    await setDoc(userReference, {
      uid: user.uid,
      email: user.email || '',
      displayName: user.displayName || user.email?.split('@')[0] || 'Customer',
      photoURL: user.photoURL || '',
      role: 'customer',
      addresses: [],
      createdAt: serverTimestamp(),
    });
  }
}

export default function AuthScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [request, response, promptAsync] = Google.useAuthRequest({
    webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID,
  });

  useEffect(() => {
    if (user) {
      router.replace('/(tabs)');
    }
  }, [router, user]);

  useEffect(() => {
    if (response?.type !== 'success') {
      return;
    }

    const idToken =
      response.authentication?.idToken ?? response.params.id_token;

    if (!idToken) {
      setGoogleLoading(false);
      setError('Google did not return an identity token.');
      return;
    }

    setGoogleLoading(true);
    signInWithCredential(auth, GoogleAuthProvider.credential(idToken))
      .then(async (credential) => {
        await ensureUserDocument(credential.user);
        router.replace('/(tabs)');
      })
      .catch((signInError: unknown) => {
        setError(
          signInError instanceof Error
            ? signInError.message
            : 'Google sign-in failed.',
        );
      })
      .finally(() => setGoogleLoading(false));
  }, [response, router]);

  async function submitEmailPassword() {
    setError('');
    setLoading(true);

    try {
      if (mode === 'signup') {
        const credential = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password,
        );
        await updateProfile(credential.user, {
          displayName: displayName.trim() || email.trim().split('@')[0],
        });
        await ensureUserDocument(credential.user);
      } else {
        const credential = await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password,
        );
        await ensureUserDocument(credential.user);
      }

      router.replace('/(tabs)');
    } catch (submitError: unknown) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : 'Authentication failed.',
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} className="flex-1 bg-slate-50">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View className="flex-1 justify-center px-6">
          <View className="mb-8 items-center">
            <View className="h-16 w-16 items-center justify-center rounded-2xl bg-rose-600">
              <Ionicons name="bag" size={34} color="white" />
            </View>
            <Text className="mt-4 text-3xl font-black text-slate-900">
              {mode === 'signin' ? 'Welcome back' : 'Create account'}
            </Text>
            <Text className="mt-2 text-sm text-slate-500">
              Sign in to track orders and save your favorites
            </Text>
          </View>

          {mode === 'signup' && (
            <TextInput
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Display name"
              autoCapitalize="words"
              className="mb-3 rounded-xl bg-white px-4 py-3.5 text-base text-slate-900"
            />
          )}
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            keyboardType="email-address"
            autoCapitalize="none"
            className="mb-3 rounded-xl bg-white px-4 py-3.5 text-base text-slate-900"
          />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            secureTextEntry
            className="mb-4 rounded-xl bg-white px-4 py-3.5 text-base text-slate-900"
          />

          {error.length > 0 && (
            <Text className="mb-3 text-sm text-rose-600">{error}</Text>
          )}

          <Pressable
            disabled={loading}
            onPress={submitEmailPassword}
            className="items-center rounded-xl bg-rose-600 py-4">
            {loading ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="font-bold text-white">
                {mode === 'signin' ? 'Sign In' : 'Create Account'}
              </Text>
            )}
          </Pressable>

          <View className="my-5 flex-row items-center">
            <View className="h-px flex-1 bg-slate-200" />
            <Text className="mx-3 text-xs text-slate-400">OR</Text>
            <View className="h-px flex-1 bg-slate-200" />
          </View>

          <Pressable
            disabled={!request || googleLoading}
            onPress={() => {
              setGoogleLoading(true);
              promptAsync();
            }}
            className="flex-row items-center justify-center rounded-xl border border-slate-200 bg-white py-4">
            {googleLoading ? (
              <ActivityIndicator color="#e11d48" />
            ) : (
              <>
                <Ionicons name="logo-google" size={20} color="#4285f4" />
                <Text className="ml-2 font-bold text-slate-800">
                  Continue with Google
                </Text>
              </>
            )}
          </Pressable>

          <Pressable
            onPress={() =>
              setMode((current) =>
                current === 'signin' ? 'signup' : 'signin',
              )
            }
            className="mt-6 items-center">
            <Text className="text-sm font-semibold text-rose-600">
              {mode === 'signin'
                ? 'New here? Create an account'
                : 'Already have an account? Sign in'}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
