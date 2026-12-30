import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ProtectedRoute } from '@/components/auth/ProtectedRoute';

const STORAGE_KEY = '@megstep/accessibility-preferences';

type FontScale = 0.85 | 1 | 1.15 | 1.3;

type AccessibilityPrefs = {
  fontScale: FontScale;
  reduceMotion: boolean;
  highContrast: boolean;
};

const DEFAULT_PREFS: AccessibilityPrefs = {
  fontScale: 1,
  reduceMotion: false,
  highContrast: false,
};

function AccessibilityContent() {
  const router = useRouter();
  const [preferences, setPreferences] =
    useState<AccessibilityPrefs>(DEFAULT_PREFS);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY).then((stored) => {
      if (stored) {
        try {
          setPreferences({ ...DEFAULT_PREFS, ...JSON.parse(stored) });
        } catch {
          setPreferences(DEFAULT_PREFS);
        }
      }
    });
  }, []);

  async function updatePreferences(next: AccessibilityPrefs) {
    setPreferences(next);
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  const contrastText = preferences.highContrast ? '#000000' : '#1E293B';
  const background = preferences.highContrast ? '#FFFFFF' : '#F4F4F4';

  return (
    <SafeAreaView
      edges={['top', 'bottom']}
      style={{ flex: 1, backgroundColor: background }}>
      <View style={styles.header}>
        <Pressable
          onPress={() => router.back()}
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={({ pressed }) => [
            styles.headerButton,
            pressed && styles.pressed,
          ]}>
          <Ionicons name="chevron-back" size={24} color="#111827" />
        </Pressable>
        <Text style={styles.headerTitle}>Accessibility</Text>
        <View style={styles.headerSpacer} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <Text
            style={[
              styles.sectionTitle,
              { color: contrastText, fontSize: 16 * preferences.fontScale },
            ]}>
            Text Size / Font Scaling
          </Text>
          <Text
            style={[
              styles.preview,
              { fontSize: 15 * preferences.fontScale, color: contrastText },
            ]}>
            Preview text: Shopping should be easy to read.
          </Text>
          <View style={styles.scaleRow}>
            {[
              { value: 0.85 as FontScale, label: 'Small' },
              { value: 1 as FontScale, label: 'Default' },
              { value: 1.15 as FontScale, label: 'Large' },
              { value: 1.3 as FontScale, label: 'Largest' },
            ].map((scale) => {
              const selected = preferences.fontScale === scale.value;
              return (
                <Pressable
                  key={scale.label}
                  onPress={() =>
                    updatePreferences({
                      ...preferences,
                      fontScale: scale.value,
                    })
                  }
                  style={({ pressed }) => [
                    styles.scaleButton,
                    selected && styles.scaleButtonSelected,
                    pressed && styles.pressed,
                  ]}>
                  <Text
                    style={[
                      styles.scaleText,
                      selected && styles.scaleTextSelected,
                    ]}>
                    {scale.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.settingRow}>
            <View style={styles.settingCopy}>
              <Text style={[styles.settingTitle, { color: contrastText }]}>
                Reduce Motion
              </Text>
              <Text style={styles.settingDescription}>
                Minimize non-essential interface animations
              </Text>
            </View>
            <Switch
              value={preferences.reduceMotion}
              onValueChange={(value) =>
                updatePreferences({ ...preferences, reduceMotion: value })
              }
              trackColor={{ false: '#CBD5E1', true: '#FD9A66' }}
              thumbColor={preferences.reduceMotion ? '#FB7701' : '#F8FAFC'}
            />
          </View>
          <View style={[styles.settingRow, styles.settingBorder]}>
            <View style={styles.settingCopy}>
              <Text style={[styles.settingTitle, { color: contrastText }]}>
                High Contrast
              </Text>
              <Text style={styles.settingDescription}>
                Increase contrast for text and controls
              </Text>
            </View>
            <Switch
              value={preferences.highContrast}
              onValueChange={(value) =>
                updatePreferences({ ...preferences, highContrast: value })
              }
              trackColor={{ false: '#CBD5E1', true: '#FD9A66' }}
              thumbColor={preferences.highContrast ? '#FB7701' : '#F8FAFC'}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = {
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0',
    backgroundColor: '#FFFFFF',
  },
  headerButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '900',
    color: '#0F172A',
  },
  headerSpacer: { width: 48 },
  pressed: { backgroundColor: '#F1F5F9' },
  content: { padding: 16 },
  card: { marginBottom: 12, borderRadius: 16, backgroundColor: '#FFFFFF', padding: 16 },
  sectionTitle: { fontWeight: '900' },
  preview: { marginTop: 10, lineHeight: 22 },
  scaleRow: { marginTop: 14, flexDirection: 'row', gap: 6 },
  scaleButton: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
  },
  scaleButtonSelected: { borderColor: '#FB7701', backgroundColor: '#FFF7F2' },
  scaleText: { fontSize: 11, fontWeight: '700', color: '#475569' },
  scaleTextSelected: { color: '#C82027' },
  settingRow: { minHeight: 72, flexDirection: 'row', alignItems: 'center' },
  settingBorder: { borderTopWidth: 1, borderTopColor: '#F1F5F9' },
  settingCopy: { flex: 1, paddingRight: 12 },
  settingTitle: { fontSize: 15, fontWeight: '800' },
  settingDescription: { marginTop: 4, fontSize: 12, color: '#64748B' },
} as const;

export default function AccessibilityScreen() {
  return (
    <ProtectedRoute>
      <AccessibilityContent />
    </ProtectedRoute>
  );
}
