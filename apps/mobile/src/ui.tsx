import { FAV_COLOR_THEMES, type ColorTheme } from '@kiyuv/shared';
import { createContext, useContext, useState, type ReactNode } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { IconBack, IconCheck, IconClose } from './icons';
import { playTone } from './sounds';

/** The website's colours (apps/client/src/app/styles.css). */
export const colors = {
  background: '#eaf3ff',
  background2: '#f6efff',
  card: '#ffffff',
  text: '#24305e',
  muted: '#5a6491',
  primary: '#2563eb',
  border: '#d9e4fb',
  right: '#bff0cc',
  wrong: '#ffd0d0',
  danger: '#c62828',
  dangerText: '#b42318',
  dangerEdge: '#f3b4ae',
};

/** Fredoka for headings, Nunito for text, as on the website. */
export const fonts = {
  display: 'Fredoka_600SemiBold',
  body: 'Nunito_600SemiBold',
  bold: 'Nunito_800ExtraBold',
};

/** The active child's favourite colour, used for buttons and highlights. */
export const KidTheme = createContext<ColorTheme>(FAV_COLOR_THEMES.blue);
export const useKidTheme = (): ColorTheme => useContext(KidTheme);

interface TapCardProps {
  label: string;
  onPress: () => void;
  children: ReactNode;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Set when the button makes its own sound. */
  silent?: boolean;
  selected?: boolean;
}

/** A large, child-sized button with the website's raised edge. */
export function TapCard({ label, onPress, children, disabled, style, silent, selected }: TapCardProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled, selected }}
      disabled={disabled}
      onPress={() => {
        if (!silent) playTone('tap');
        onPress();
      }}
      style={({ pressed }) => [styles.card, style, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}

type Kind = 'primary' | 'secondary' | 'danger' | 'outline' | 'link';

interface BtnProps {
  label: string;
  onPress: () => void;
  kind?: Kind;
  big?: boolean;
  small?: boolean;
  disabled?: boolean;
  icon?: ReactNode;
  silent?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Btn({ label, onPress, kind = 'primary', big, small, disabled, icon, silent, style }: BtnProps) {
  const theme = useKidTheme();
  const face: Record<Kind, { bg: string; edge: string; ink: string }> = {
    primary: { bg: theme.hex, edge: 'rgba(0,0,0,0.25)', ink: '#ffffff' },
    secondary: { bg: colors.card, edge: colors.border, ink: colors.text },
    danger: { bg: colors.danger, edge: 'rgba(0,0,0,0.25)', ink: '#ffffff' },
    outline: { bg: colors.card, edge: colors.dangerEdge, ink: colors.dangerText },
    link: { bg: 'transparent', edge: 'transparent', ink: '#1d4ed8' },
  };
  const { bg, edge, ink } = face[kind];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={() => {
        if (!silent) playTone('tap');
        onPress();
      }}
      style={({ pressed }) => [
        styles.btn,
        big && styles.btnBig,
        small && styles.btnSmall,
        { backgroundColor: bg, borderColor: kind === 'primary' || kind === 'danger' ? 'rgba(0,0,0,0.12)' : edge },
        kind !== 'link' && { borderBottomColor: edge, borderBottomWidth: 6 },
        disabled && styles.disabled,
        pressed && styles.pressed,
        style,
      ]}
    >
      {icon}
      <Text
        style={[
          styles.btnText,
          { color: ink },
          big && styles.btnTextBig,
          small && styles.btnTextSmall,
          kind === 'link' && styles.linkText,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function IconBtn({ label, onPress, children, off, silent }: Omit<TapCardProps, 'style'> & { off?: boolean }) {
  return (
    <TapCard label={label} onPress={onPress} silent={silent} style={[styles.iconBtn, off && styles.iconOff]}>
      {children}
    </TapCard>
  );
}

export function BackButton({ onPress, label = 'Back' }: { onPress: () => void; label?: string }) {
  return (
    <Btn
      label={label}
      kind="secondary"
      small
      icon={<IconBack size={20} color={colors.text} />}
      onPress={onPress}
      style={styles.back}
    />
  );
}

export const text = StyleSheet.create({
  title: { fontFamily: fonts.display, fontSize: 28, lineHeight: 34, color: colors.text, textAlign: 'center' },
  heading: { fontFamily: fonts.display, fontSize: 22, color: colors.text },
  sub: { fontFamily: fonts.display, fontSize: 18, color: colors.text },
  body: { fontFamily: fonts.body, fontSize: 17, lineHeight: 24, color: colors.muted, textAlign: 'center' },
  plain: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, color: colors.text },
  strong: { fontFamily: fonts.bold, fontSize: 16, color: colors.text },
  hint: { fontFamily: fonts.body, fontSize: 14, lineHeight: 20, color: colors.muted },
  error: { fontFamily: fonts.bold, fontSize: 16, color: '#9f1c12', textAlign: 'center' },
});

export function ErrorBox({ message }: { message: string }) {
  if (!message) return null;
  return (
    <View style={styles.errorBox} accessibilityLiveRegion="assertive">
      <Text style={text.error}>{message}</Text>
    </View>
  );
}

export function Field(props: TextInputProps & { label?: string; hint?: string }) {
  const { label, hint, style, ...input } = props;
  return (
    <View style={styles.field}>
      {label ? <Text style={text.strong}>{label}</Text> : null}
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#8a93bd"
        {...input}
        style={[styles.input, style]}
      />
      {hint ? <Text style={text.hint}>{hint}</Text> : null}
    </View>
  );
}

export function PinField({ value, onChange, label, onSubmit }: { value: string; onChange: (v: string) => void; label: string; onSubmit?: () => void }) {
  return (
    <TextInput
      accessibilityLabel={label}
      style={[styles.input, styles.pin]}
      value={value}
      onChangeText={(next) => onChange(next.replace(/\D/g, '').slice(0, 6))}
      onSubmitEditing={onSubmit}
      keyboardType="number-pad"
      secureTextEntry
      autoFocus
      maxLength={6}
      placeholder="······"
      placeholderTextColor="#8a93bd"
    />
  );
}

interface Option<T> {
  value: T;
  label: string;
}

/** The phone's version of a drop-down list. */
export function Select<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: readonly Option<T>[]; onChange: (value: T) => void }) {
  const [open, setOpen] = useState(false);
  const chosen = options.find((o) => o.value === value)?.label ?? '';
  return (
    <View style={styles.field}>
      <Text style={text.strong}>{label}</Text>
      <TapCard label={`${label}: ${chosen}`} onPress={() => setOpen(true)} style={styles.select}>
        <Text style={text.strong}>{chosen} ▾</Text>
      </TapCard>
      {open ? (
        <Sheet title={label} onClose={() => setOpen(false)}>
          {options.map((o) => (
            <TapCard
              key={o.value}
              label={o.label}
              selected={o.value === value}
              onPress={() => {
                onChange(o.value);
                setOpen(false);
              }}
              style={o.value === value && styles.chosen}
            >
              <Text style={text.strong}>{o.label}</Text>
            </TapCard>
          ))}
        </Sheet>
      ) : null}
    </View>
  );
}

/** Shown at the top of the learner's pages (the website's greeting). */
export const PageTop = createContext<ReactNode>(null);

/** One scrolling page, with the website's footer. */
export function Page({ children }: { children: ReactNode }) {
  const top = useContext(PageTop);
  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      {top}
      {children}
      <Text style={styles.footer}>Kiyuv Learning Academy · Ad-free · No tracking</Text>
    </ScrollView>
  );
}

/** A popup over the screen, as the website's modals. */
export function Sheet({ title, onClose, children }: { title?: string; onClose: () => void; children: ReactNode }) {
  return (
    <Modal transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <View style={styles.sheet} accessibilityViewIsModal>
          <View style={styles.sheetHead}>
            <Text style={[text.heading, styles.flex]}>{title}</Text>
            <IconBtn label="Close" onPress={onClose}>
              <IconClose color={colors.text} />
            </IconBtn>
          </View>
          <ScrollView contentContainerStyle={styles.sheetBody} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export function CheckRow({ label, checked, onChange }: { label: string; checked: boolean; onChange: (next: boolean) => void }) {
  const theme = useKidTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      accessibilityLabel={label}
      onPress={() => onChange(!checked)}
      style={styles.checkRow}
    >
      <View style={[styles.box, checked && { backgroundColor: theme.hex, borderColor: theme.hex }]}>
        {checked ? <IconCheck size={18} color="#ffffff" /> : null}
      </View>
      <Text style={[text.plain, styles.flex]}>{label}</Text>
    </Pressable>
  );
}

/** The website's browser confirm box. */
export function confirm(message: string, onYes: () => void): void {
  Alert.alert('Please check', message, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'OK', onPress: onYes },
  ]);
}

interface ChoiceProps<T extends string | number> {
  label: string;
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** A row of chips where one is selected. */
export function Choice<T extends string | number>({ label, options, value, onChange }: ChoiceProps<T>) {
  return (
    <View style={styles.field} accessibilityLabel={label}>
      <Text style={text.strong}>{label}</Text>
      <View style={styles.chips}>
        {options.map((option) => (
          <TapCard
            key={option.value}
            label={`${label}: ${option.label}`}
            selected={option.value === value}
            onPress={() => onChange(option.value)}
            style={[styles.chip, option.value === value && styles.chosen]}
          >
            <Text style={text.strong}>{option.label}</Text>
          </TapCard>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: 16, gap: 16 },
  footer: { fontFamily: fonts.body, fontSize: 13, textAlign: 'center', color: colors.muted, paddingVertical: 8 },
  flex: { flex: 1 },
  card: {
    minHeight: 56,
    padding: 14,
    borderRadius: 22,
    borderWidth: 2,
    borderBottomWidth: 5,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { transform: [{ translateY: 3 }] },
  disabled: { opacity: 0.55 },
  btn: {
    flexDirection: 'row',
    gap: 8,
    minHeight: 52,
    paddingHorizontal: 22,
    borderRadius: 999,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnBig: { minHeight: 60 },
  btnSmall: { minHeight: 44, paddingHorizontal: 16 },
  btnText: { fontFamily: fonts.display, fontSize: 18, textAlign: 'center', flexShrink: 1 },
  btnTextBig: { fontSize: 21 },
  btnTextSmall: { fontSize: 16 },
  linkText: { fontFamily: fonts.bold, fontSize: 16, textDecorationLine: 'underline' },
  iconBtn: { width: 44, height: 44, minHeight: 44, padding: 0, borderRadius: 22 },
  iconOff: { backgroundColor: '#f1f3fa' },
  back: { alignSelf: 'flex-start' },
  errorBox: { padding: 12, borderRadius: 14, borderWidth: 2, borderColor: colors.dangerEdge, backgroundColor: '#fff0ef' },
  field: { gap: 6, alignSelf: 'stretch' },
  input: {
    minHeight: 56,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 3,
    borderColor: colors.border,
    backgroundColor: colors.card,
    fontFamily: fonts.bold,
    fontSize: 18,
    color: colors.text,
  },
  pin: { alignSelf: 'stretch', textAlign: 'center', fontSize: 30, letterSpacing: 12 },
  select: { alignItems: 'flex-start' },
  chosen: { borderColor: colors.primary, backgroundColor: '#dbe7ff' },
  backdrop: { flex: 1, backgroundColor: 'rgba(20, 24, 50, 0.55)', justifyContent: 'center', padding: 14 },
  sheet: { maxHeight: '92%', borderRadius: 30, backgroundColor: colors.card, padding: 16, gap: 10 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  sheetBody: { gap: 12, paddingBottom: 6 },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  box: { width: 30, height: 30, borderRadius: 8, borderWidth: 3, borderColor: colors.border, alignItems: 'center', justifyContent: 'center' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 48, minWidth: 48, padding: 10 },
});
