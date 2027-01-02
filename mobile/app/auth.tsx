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
  StyleSheet,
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
        await credential.user.getIdToken(true);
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
        await credential.user.getIdToken(true);
        await ensureUserDocument(credential.user);
      } else {
        const credential = await signInWithEmailAndPassword(
          auth,
          email.trim(),
          password,
        );
        await credential.user.getIdToken(true);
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
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <KeyboardAvoidingView
        style={styles.keyboardView}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.container}>
          <View style={styles.brand}>
            <View style={styles.brandIcon}>
              <Ionicons name="bag" size={34} color="white" />
            </View>
            <Text style={styles.title}>
              {mode === 'signin' ? 'Welcome back' : 'Create account'}
            </Text>
            <Text style={styles.subtitle}>
              Sign in to track orders and save your favorites
            </Text>
          </View>

          <View style={styles.card}>
            {mode === 'signup' && (
              <TextInput
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Display name"
                autoCapitalize="words"
                style={styles.input}
              />
            )}
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="Email"
              keyboardType="email-address"
              autoCapitalize="none"
              style={styles.input}
            />
            <TextInput
              value={password}
              onChangeText={setPassword}
              placeholder="Password"
              secureTextEntry
              style={[styles.input, styles.passwordInput]}
            />

            {error.length > 0 && (
              <Text style={styles.error}>{error}</Text>
            )}

            <Pressable
              disabled={loading}
              onPress={submitEmailPassword}
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.primaryButtonPressed,
              ]}>
              {loading ? (
                <ActivityIndicator color="white" />
              ) : (
                <Text style={styles.primaryButtonText}>
                  {mode === 'signin' ? 'Sign In' : 'Create Account'}
                </Text>
              )}
            </Pressable>

            <View style={styles.dividerRow}>
              <View style={styles.divider} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.divider} />
            </View>

            <Pressable
              disabled={!request || googleLoading}
              onPress={() => {
                setGoogleLoading(true);
                promptAsync();
              }}
              style={({ pressed }) => [
                styles.googleButton,
                pressed && styles.googleButtonPressed,
              ]}>
              {googleLoading ? (
                <ActivityIndicator color="#FB7701" />
              ) : (
                <>
                  <Ionicons name="logo-google" size={20} color="#4285f4" />
                  <Text style={styles.googleButtonText}>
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
              style={({ pressed }) => [
                styles.switchModeButton,
                pressed && styles.switchModePressed,
              ]}>
              <Text style={styles.switchModeText}>
                {mode === 'signin'
                  ? 'New here? Create an account'
                  : 'Already have an account? Sign in'}
              </Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#F8FAFC' },
  keyboardView: { flex: 1 },
  container: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  brand: {
    marginBottom: 24,
    alignItems: 'center',
  },
  brandIcon: {
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: '#E11D48',
  },
  title: {
    marginTop: 16,
    fontSize: 30,
    fontWeight: '900',
    color: '#0F172A',
  },
  subtitle: {
    marginTop: 8,
    fontSize: 14,
    color: '#64748B',
  },
  card: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    padding: 16,
  },
  input: {
    width: '100%',
    height: 48,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    fontSize: 16,
    color: '#0F172A',
  },
  passwordInput: { marginBottom: 4 },
  error: {
    marginBottom: 12,
    marginTop: 8,
    fontSize: 13,
    color: '#C82027',
  },
  primaryButton: {
    width: '100%',
    height: 50,
    marginTop: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    backgroundColor: '#FB7701',
  },
  primaryButtonPressed: { backgroundColor: '#D95F00' },
  primaryButtonText: { fontSize: 16, fontWeight: '800', color: '#FFFFFF' },
  dividerRow: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
  },
  divider: { flex: 1, height: 1, backgroundColor: '#E2E8F0' },
  dividerText: {
    marginHorizontal: 12,
    fontSize: 12,
    color: '#94A3B8',
  },
  googleButton: {
    width: '100%',
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
  },
  googleButtonPressed: { backgroundColor: '#F8FAFC' },
  googleButtonText: {
    marginLeft: 8,
    fontSize: 15,
    fontWeight: '800',
    color: '#1E293B',
  },
  switchModeButton: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchModePressed: { opacity: 0.7 },
  switchModeText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#C82027',
  },
});
