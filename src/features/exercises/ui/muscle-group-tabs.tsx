import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { colors, spacing } from '@/theme';

import { MUSCLE_GROUPS, type MuscleGroupId } from '../domain/labels';

export interface MuscleGroupTabsProps {
  selected: MuscleGroupId | null;
  onSelect: (group: MuscleGroupId | null) => void;
}

const OPTIONS: { id: MuscleGroupId | null; label: string }[] = [
  { id: null, label: 'Todos' },
  ...MUSCLE_GROUPS.map(({ id, label }) => ({ id, label })),
];

/** Underlined text tabs, as in the Figma library screen. */
export function MuscleGroupTabs({ selected, onSelect }: MuscleGroupTabsProps) {
  return (
    <View style={styles.wrapper}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.row}
      >
        {OPTIONS.map((option) => {
          const active = option.id === selected;
          return (
            <Pressable
              key={option.label}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => onSelect(option.id)}
              style={[styles.tab, active && styles.activeTab]}
            >
              <AppText tone={active ? 'primary' : 'secondary'}>{option.label}</AppText>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border.default,
  },
  row: { gap: spacing.xl },
  tab: { paddingVertical: spacing.md, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  activeTab: { borderBottomColor: colors.text.primary },
});
