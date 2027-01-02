import { Ionicons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewProps,
} from 'react-native';

import { theme } from '@/constants/theme';

export function ScreenHeader({
  title,
  onBack,
  action,
}: {
  title: string;
  onBack: () => void;
  action?: ReactNode;
}) {
  return (
    <View style={styles.header}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Go back"
        onPress={onBack}
        style={styles.headerAction}>
        <Ionicons name="chevron-back" size={24} color={theme.colors.text} />
      </Pressable>
      <Text numberOfLines={1} style={styles.headerTitle}>{title}</Text>
      <View style={styles.headerAction}>{action}</View>
    </View>
  );
}

export function SectionCard({
  children,
  style,
}: ViewProps & { children: ReactNode }) {
  return (
    <View style={[styles.card, style]}>
      {children}
    </View>
  );
}

export function SettingRow({
  label,
  value,
  icon,
  onPress,
  border = true,
  right,
}: {
  label: string;
  value?: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
  border?: boolean;
  right?: ReactNode;
}) {
  const content = (
    <>
      <View style={styles.settingLeft}>
        {icon ? (
          <View style={styles.settingIcon}>
            <Ionicons name={icon} size={20} color={theme.colors.primary} />
          </View>
        ) : null}
        <Text style={styles.settingLabel}>{label}</Text>
      </View>
      <View style={styles.settingRight}>
        {value ? <Text style={styles.settingValue}>{value}</Text> : null}
        {right}
        {onPress ? (
          <Ionicons name="chevron-forward" size={18} color={theme.colors.softMuted} />
        ) : null}
      </View>
    </>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.settingRow,
          border && styles.settingBorder,
          pressed && styles.pressed,
        ]}>
        {content}
      </Pressable>
    );
  }

  return (
    <View style={[styles.settingRow, border && styles.settingBorder]}>
      {content}
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
  loading,
  style,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  style?: object;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.primaryButton,
        (disabled || loading) && styles.disabled,
        pressed && !(disabled || loading) && styles.primaryPressed,
        style,
      ]}>
      <Text style={styles.primaryButtonText}>{loading ? 'Please wait...' : label}</Text>
    </Pressable>
  );
}

export function PillChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.pill,
        active ? styles.pillActive : styles.pillInactive,
        pressed && styles.pressed,
      ]}>
      <Text style={[styles.pillText, active && styles.pillTextActive]}>
        {label}
      </Text>
    </Pressable>
  );
}

export function EmptyState({
  title,
  subtitle,
  icon = 'file-tray-outline',
}: {
  title: string;
  subtitle?: string;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  return (
    <View style={styles.empty}>
      <View style={styles.emptyIcon}>
        <Ionicons name={icon} size={28} color={theme.colors.primary} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function FormInput({
  label,
  style,
  ...props
}: TextInputProps & { label: string; style?: object }) {
  return (
    <View style={[styles.field, style]}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        placeholderTextColor={theme.colors.softMuted}
        style={styles.input}
        {...props}
      />
    </View>
  );
}

export function PageScroll({
  children,
  bottomPadding = 32,
}: {
  children: ReactNode;
  bottomPadding?: number;
}) {
  return (
    <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{ padding: 16, paddingBottom: bottomPadding }}>
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border,
    backgroundColor: theme.colors.card,
    paddingHorizontal: 8,
  },
  headerAction: {
    width: theme.touchTarget,
    height: theme.touchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '900',
    color: theme.colors.text,
  },
  card: {
    borderRadius: theme.radius.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
  },
  settingRow: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
  },
  settingBorder: { borderBottomWidth: 1, borderBottomColor: theme.colors.border },
  settingLeft: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  settingIcon: {
    width: 36,
    height: 36,
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: theme.colors.primarySoft,
  },
  settingLabel: { flex: 1, fontSize: 14, fontWeight: '800', color: theme.colors.text },
  settingRight: { flexDirection: 'row', alignItems: 'center' },
  settingValue: { marginRight: 8, fontSize: 12, fontWeight: '700', color: theme.colors.muted },
  primaryButton: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.card,
    backgroundColor: theme.colors.primary,
  },
  primaryPressed: { opacity: 0.88 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '900' },
  disabled: { opacity: 0.55 },
  pill: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.pill,
    paddingHorizontal: 16,
  },
  pillActive: { borderWidth: 1, borderColor: theme.colors.primary, backgroundColor: theme.colors.primary },
  pillInactive: { borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.card },
  pillText: { fontSize: 12, fontWeight: '800', color: theme.colors.text },
  pillTextActive: { color: '#FFFFFF' },
  pressed: { opacity: 0.75 },
  empty: {
    minHeight: 180,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.card,
    borderWidth: 1,
    borderColor: theme.colors.border,
    backgroundColor: theme.colors.card,
    padding: 24,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 28,
    backgroundColor: theme.colors.primarySoft,
  },
  emptyTitle: { marginTop: 12, fontSize: 16, fontWeight: '900', color: theme.colors.text },
  emptySubtitle: { marginTop: 6, textAlign: 'center', fontSize: 13, color: theme.colors.muted },
  field: { marginBottom: 12 },
  fieldLabel: { marginBottom: 6, fontSize: 12, fontWeight: '800', color: theme.colors.muted },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: theme.colors.border,
    borderRadius: theme.radius.input,
    backgroundColor: theme.colors.card,
    paddingHorizontal: 14,
    color: theme.colors.text,
  },
});
