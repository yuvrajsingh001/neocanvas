import { type ReactNode, useState } from 'react';
import { Pressable, Text, View, type PressableProps } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { scriptHeadlineStyle } from '../../lib/typography';
import { useTheme } from '../../lib/ThemeContext';
import { fonts } from '../../lib/theme';

type TabOption<T extends string> = { id: T; label: string };

/** Themed option surfaces â€” follow the page field, not pure black/white. */
function usePlainOptionSurface() {
  const { colors, scheme } = useTheme();
  const plainBg = colors.panel;
  const plainInk = colors.ink;
  return { colors, scheme, plainBg, plainInk };
}

export function TabBar<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: TabOption<T>[];
  active: T;
  onChange: (id: T) => void;
}) {
  const { colors } = useTheme();

  return (
    <View className="flex-row border-b border-frame-border" style={{ borderBottomColor: colors.border }}>
      {tabs.map((tab) => {
        const selected = tab.id === active;
        return (
          <Pressable
            key={tab.id}
            onPress={() => onChange(tab.id)}
            className="flex-1 items-center py-3"
            style={{
              marginBottom: -1,
              borderBottomWidth: selected ? 2 : 0,
              borderBottomColor: colors.gold,
            }}
          >
            <Text
              className="font-mono text-[11px] uppercase tracking-[1.2px]"
              style={{ color: selected ? colors.gold : colors.muted, fontWeight: selected ? '600' : '400' }}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** Simple underlined tabs â€” primary navigation level. */
export function UnderlineTabs<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <TabBar
      tabs={options.map((opt) => ({ id: opt.value, label: opt.label }))}
      active={value}
      onChange={onChange}
    />
  );
}

/** Pill segmented bar â€” secondary / high-stakes choices (distinct from underlined tabs). */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  prominent = false,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  prominent?: boolean;
}) {
  const { colors, plainBg, plainInk } = usePlainOptionSurface();

  return (
    <View
      className="flex-row overflow-hidden rounded border"
      style={{ backgroundColor: plainBg, borderColor: colors.border }}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => onChange(opt.value)}
            className="flex-1 items-center justify-center"
            style={{
              paddingVertical: prominent ? 12 : 10,
              backgroundColor: selected ? colors.text : 'transparent',
              borderRadius: 2,
              margin: 2,
            }}
          >
            <Text
              style={{
                fontFamily: fonts.mono,
                fontSize: prominent ? 11 : 10,
                letterSpacing: 1,
                color: selected ? colors.bg : colors.muted,
                fontWeight: '600',
                textTransform: 'uppercase',
              }}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function OptionSection({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <View className="mb-4">
      {label ? <Text className="mb-2 font-sans text-[13px] text-frame-muted">{label}</Text> : null}
      {children}
    </View>
  );
}

export function TabIntro({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
}) {
  return (
    <View className="pb-3">
      <Text className="font-mono text-[11px] uppercase tracking-[1.2px] text-frame-subtle">{eyebrow}</Text>
      <View className="mt-3 mb-5">
        <Text className="font-brand text-[28px] text-frame-ink" style={scriptHeadlineStyle}>
          {title}
        </Text>
        <Text className="mt-1 max-w-md font-sans text-[15px] leading-6 text-frame-muted">{subtitle}</Text>
      </View>
    </View>
  );
}

/** Compact trigger that expands the option list downward. */
export function DropdownSelect<T extends string>({
  options,
  value,
  onChange,
  placeholder = 'Select',
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  placeholder?: string;
}) {
  const { colors, plainBg, plainInk } = usePlainOptionSurface();
  const [open, setOpen] = useState(false);
  const current = options.find((o) => o.value === value);

  return (
    <View>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        className="flex-row items-center justify-between rounded border px-4 py-3.5"
        style={{ backgroundColor: plainBg, borderColor: colors.border }}
        accessibilityRole="button"
        accessibilityLabel={current?.label || placeholder}
      >
        <Text className="font-sans text-[14px]" style={{ color: plainInk }}>
          {current?.label || placeholder}
        </Text>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={colors.muted} />
      </Pressable>
      {open ? (
        <View
          className="mt-1 overflow-hidden rounded border"
          style={{ backgroundColor: colors.elevated, borderColor: colors.border }}
        >
          {options.map((opt, index) => {
            const selected = opt.value === value;
            return (
              <Pressable
                key={String(opt.value)}
                onPress={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className="flex-row items-center justify-between px-4 py-3.5"
                style={{
                  borderTopWidth: index > 0 ? 1 : 0,
                  borderTopColor: colors.line,
                  backgroundColor: selected ? colors.goldMuted : 'transparent',
                }}
              >
                <Text
                  className="font-sans text-[14px]"
                  style={{ color: selected ? colors.gold : plainInk, fontWeight: selected ? '600' : '400' }}
                >
                  {opt.label}
                </Text>
                {selected ? <Ionicons name="checkmark" size={16} color={colors.gold} /> : null}
              </Pressable>
            );
          })}
        </View>
      ) : null}
    </View>
  );
}

export function OptionList<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { colors, plainBg, plainInk } = usePlainOptionSurface();

  return (
    <View
      className="overflow-hidden rounded-xl border border-frame-border"
      style={{ backgroundColor: plainBg, borderColor: colors.border }}
    >
      {options.map((opt, index) => {
        const selected = opt.value === value;
        return (
          <Pressable
            key={String(opt.value)}
            onPress={() => onChange(opt.value)}
            className="flex-row items-center justify-between px-4 py-3.5"
            style={{
              backgroundColor: plainBg,
              borderTopWidth: index > 0 ? 1 : 0,
              borderTopColor: colors.border,
            }}
          >
            <Text
              className="font-sans text-[15px]"
              style={{ color: selected ? plainInk : colors.muted, fontWeight: selected ? '600' : '400' }}
            >
              {opt.label}
            </Text>
            {selected ? <Ionicons name="checkmark" size={20} color={colors.accent} /> : <View style={{ width: 20 }} />}
          </Pressable>
        );
      })}
    </View>
  );
}

type ActionItem = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  active?: boolean;
  onPress: () => void;
};

export function ActionTileRow({ actions }: { actions: ActionItem[] }) {
  const { colors, plainBg, plainInk } = usePlainOptionSurface();

  return (
    <View className="flex-row justify-between gap-2">
      {actions.map((action) => (
        <Pressable
          key={action.label}
          onPress={action.onPress}
          className="flex-1 items-center rounded-xl py-4"
          style={{
            backgroundColor: action.active ? plainInk : plainBg,
            borderWidth: 1,
            borderColor: action.active ? plainInk : colors.border,
          }}
        >
          <Ionicons name={action.icon} size={22} color={action.active ? plainBg : plainInk} />
          <Text
            className="mt-2 font-sans text-[12px]"
            style={{ color: action.active ? plainBg : plainInk }}
          >
            {action.label}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

export function StepperRow({
  label,
  value,
  min,
  max,
  step = 5,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  const { colors, plainBg, plainInk } = usePlainOptionSurface();

  return (
    <View className="mb-4 flex-row items-center justify-between">
      <Text className="font-sans text-[15px] text-frame-ink">{label}</Text>
      <View className="flex-row items-center gap-3">
        <Pressable
          onPress={() => onChange(Math.max(min, value - step))}
          hitSlop={8}
          className="h-9 w-9 items-center justify-center rounded-full border"
          style={{ backgroundColor: plainBg, borderColor: colors.border }}
        >
          <Ionicons name="remove" size={18} color={plainInk} />
        </Pressable>
        <Text className="min-w-[36px] text-center font-sans text-[15px] text-frame-ink">{value}</Text>
        <Pressable
          onPress={() => onChange(Math.min(max, value + step))}
          hitSlop={8}
          className="h-9 w-9 items-center justify-center rounded-full border"
          style={{ backgroundColor: plainBg, borderColor: colors.border }}
        >
          <Ionicons name="add" size={18} color={plainInk} />
        </Pressable>
      </View>
    </View>
  );
}

export function TextOptionButton({
  label,
  tone = 'default',
  ...rest
}: PressableProps & { label: string; tone?: 'default' | 'danger' }) {
  const { colors } = useTheme();

  return (
    <Pressable className="items-center py-3" {...rest}>
      <Text className="font-sans text-[15px]" style={{ color: tone === 'danger' ? colors.danger : colors.muted }}>
        {label}
      </Text>
    </Pressable>
  );
}
