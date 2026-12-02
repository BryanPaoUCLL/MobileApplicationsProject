import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useTranslation } from 'react-i18next';
import { useThemeColors } from '../theme/theme';
import { Text } from './primitives/Text';

type SpendingTab = 'overview' | 'statistics' | 'history';

interface SpendingTabBarProps {
  activeTab: SpendingTab;
}

export function SpendingTabBar({ activeTab }: SpendingTabBarProps) {
  const colors = useThemeColors();
  const { t } = useTranslation();
  const { width } = useWindowDimensions();

  const tabs: Array<{
    key: SpendingTab;
    icon: 'wallet-outline' | 'bar-chart-outline' | 'time-outline';
    path: '/overview' | '/statistics' | '/history';
  }> = [
    { key: 'overview', icon: 'wallet-outline', path: '/overview' },
    { key: 'statistics', icon: 'bar-chart-outline', path: '/statistics' },
    { key: 'history', icon: 'time-outline', path: '/history' },
  ];

  return (
    <View
      accessibilityRole="tablist"
      style={[styles.bar, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      <View style={styles.content}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.key;
          const label = t(`navigation.${tab.key}`);

          return (
            <Pressable
              accessibilityRole="tab"
              accessibilityLabel={label}
              aria-selected={isActive}
              key={tab.key}
              onPress={() => {
                if (!isActive) {
                  router.replace(tab.path);
                }
              }}
              style={({ pressed }) => [
                styles.tab,
                width < 400 && styles.compactTab,
                isActive && { backgroundColor: colors.accentSoft },
                pressed && styles.pressed,
              ]}
            >
              <Ionicons
                color={isActive ? colors.accentText : colors.mutedText}
                name={tab.icon}
                size={22}
              />
              <Text color={isActive ? colors.accentText : colors.mutedText} size="sm" weight="bold">
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    width: '100%',
    borderTopWidth: 1,
  },
  content: {
    width: '100%',
    maxWidth: 960,
    minHeight: 68,
    alignSelf: 'center',
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  tab: {
    flex: 1,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    borderRadius: 14,
  },
  pressed: {
    opacity: 0.72,
  },
  compactTab: {
    flexDirection: 'column',
    gap: 2,
  },
});
