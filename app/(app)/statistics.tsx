import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppHeader } from '../../src/components/AppHeader';
import { MonthlySpendingChart } from '../../src/components/MonthlySpendingChart';
import { Screen } from '../../src/components/primitives/Screen';
import { Spinner } from '../../src/components/primitives/Spinner';
import { Text } from '../../src/components/primitives/Text';
import { SpendingTabBar } from '../../src/components/SpendingTabBar';
import { StyledButton } from '../../src/components/StyledButton';
import { convertPurchase } from '../../src/services/exchangeRateService';
import type { PreferredCurrency } from '../../src/services/profileService';
import type { Purchase } from '../../src/services/purchaseService';
import { useAuthStore } from '../../src/state/useAuthStore';
import { useExchangeRates } from '../../src/state/useExchangeRates';
import { usePreferredCurrency } from '../../src/state/usePreferredCurrency';
import { usePurchases } from '../../src/state/usePurchases';
import { useThemeColors } from '../../src/theme/theme';
import { formatCurrency } from '../../src/utils/formatCurrency';

type PurchaseAmount = { purchase: Purchase; amountMinor: number };

export default function StatisticsScreen() {
  const colors = useThemeColors();
  const { t } = useTranslation();
  const userId = useAuthStore((state) => state.user?.id);

  return (
    <Screen padding="none" scrollable={false}>
      <AppHeader authenticated={Boolean(userId)} />
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.page}>
          <View style={styles.intro}>
            <Text size="xl" weight="bold">{t('statistics.title')}</Text>
            <Text color={colors.mutedText}>{t('statistics.subtitle')}</Text>
          </View>
          {userId ? <StatisticsContent key={userId} userId={userId} /> : (
            <View style={[styles.loginPrompt, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <Text size="lg" weight="bold" align="center">{t('statistics.loginPromptTitle')}</Text>
              <Text color={colors.mutedText} align="center">{t('statistics.loginPromptDescription')}</Text>
              <Pressable
                accessibilityRole="button"
                onPress={() => router.navigate('/login')}
                style={({ pressed }) => [
                  styles.loginButton,
                  { backgroundColor: pressed ? colors.accentPressed : colors.accent },
                  pressed && styles.pressed,
                ]}
              >
                <Text color={colors.buttonText} weight="bold">{t('landing.loginCta')}</Text>
              </Pressable>
            </View>
          )}
        </View>
      </ScrollView>
      <SpendingTabBar activeTab="statistics" />
    </Screen>
  );
}

function StatisticsContent({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const { state, refresh } = usePurchases(userId, 'all');
  const purchases = state.status === 'ready' ? state.purchases : [];
  const preference = usePreferredCurrency(userId);
  const preferred = preference.state.status === 'ready' ? preference.state.currency : undefined;
  const needsRates = Boolean(preferred && purchases.some(({ currency }) => currency !== preferred.code));
  const exchange = useExchangeRates(needsRates);
  const rates = exchange.state.status === 'ready' ? exchange.state.rates : undefined;

  if (state.status === 'loading') return <Spinner color={colors.accentText} />;
  if (state.status === 'error') {
    return (
      <View style={styles.section}>
        <Text color={colors.danger}>{t('purchase.loadError')}</Text>
        <StyledButton label={t('games.retry')} variant="secondary" onPress={refresh} />
      </View>
    );
  }
  if (purchases.length === 0) {
    return (
      <View style={styles.section}>
        <Text color={colors.mutedText}>{t('overview.noPurchases')}</Text>
        <StyledButton label={t('navigation.games')} variant="secondary" onPress={() => router.navigate('/games')} />
      </View>
    );
  }
  if (preference.state.status === 'loading' || (needsRates && exchange.state.status === 'loading')) {
    return <Spinner color={colors.accentText} />;
  }

  const converted = preferred ? purchases.flatMap((purchase): PurchaseAmount[] => {
    const amountMinor = convertPurchase(purchase, preferred, rates);
    return amountMinor === null ? [] : [{ purchase, amountMinor }];
  }) : [];

  if (preferred && converted.length === purchases.length) {
    return (
      <>
        {needsRates && <Text size="sm" color={colors.mutedText}>{t('overview.estimatedTotal')}</Text>}
        <StatisticsBreakdown amounts={converted} currency={preferred} />
      </>
    );
  }

  const groups = new Map<string, { currency: PreferredCurrency; amounts: PurchaseAmount[] }>();
  for (const purchase of purchases) {
    const code = purchase.currency;
    const group = groups.get(code) ?? { currency: { code, minorUnit: purchase.minorUnit }, amounts: [] };
    group.amounts.push({ purchase, amountMinor: purchase.amountMinor });
    groups.set(code, group);
  }

  return (
    <>
      <View style={styles.section}>
        <Text color={colors.mutedText}>{t('statistics.conversionUnavailable')}</Text>
        <StyledButton label={t('games.retry')} variant="secondary" onPress={() => {
          if (preference.state.status === 'error') preference.retry();
          else exchange.retry();
        }} />
      </View>
      {[...groups.values()].map(({ currency, amounts }) => (
        <View key={currency.code} style={styles.section}>
          <Text size="lg" weight="bold">{currency.code}</Text>
          <StatisticsBreakdown amounts={amounts} currency={currency} />
        </View>
      ))}
    </>
  );
}

function StatisticsBreakdown({ amounts, currency }: { amounts: PurchaseAmount[]; currency: PreferredCurrency }) {
  const { t, i18n } = useTranslation();
  const colors = useThemeColors();
  const categoryTotals = new Map<string, number>();
  const gameTotals = new Map<string | null, number>();
  let total = 0;
  for (const { purchase: { category, gameName }, amountMinor } of amounts) {
    total += amountMinor;
    categoryTotals.set(category, (categoryTotals.get(category) ?? 0) + amountMinor);
    gameTotals.set(gameName, (gameTotals.get(gameName) ?? 0) + amountMinor);
  }

  const average = Math.round(total / amounts.length);
  const categoryRows = [...categoryTotals].sort(([, first], [, second]) => second - first);
  const gameRows = [...gameTotals].sort(([, first], [, second]) => second - first);
  const format = (amount: number) => formatCurrency(amount, currency.code, i18n.resolvedLanguage ?? 'en', currency.minorUnit);
  const cardColors = { backgroundColor: colors.surface, borderColor: colors.border };

  return (
    <>
      <View style={styles.summaryGrid}>
        <StatisticCard label={t('statistics.totalSpent')} value={format(total)} />
        <StatisticCard label={t('statistics.averagePurchase')} value={format(average)} />
      </View>
      <MonthlySpendingChart key={currency.code} amounts={amounts} currency={currency} />
      <View style={styles.section}>
        <Text size="lg" weight="bold">{t('statistics.byCategory')}</Text>
        <View style={[styles.card, cardColors]}>
          {categoryRows.map(([category, amount]) => (
            <View key={category} style={styles.breakdownRow}>
              <View style={styles.rowLabel}>
                <Text weight="bold">{t(`categories.${category}`, { defaultValue: category })}</Text>
                <Text color={colors.mutedText}>{format(amount)}</Text>
              </View>
              <View style={[styles.track, { backgroundColor: colors.border }]}>
                <View style={[styles.fill, { backgroundColor: colors.accent, width: `${total > 0 ? amount / total * 100 : 0}%` }]} />
              </View>
            </View>
          ))}
        </View>
      </View>
      <View style={styles.section}>
        <Text size="lg" weight="bold">{t('statistics.byGame')}</Text>
        <View style={[styles.card, cardColors]}>
          {gameRows.map(([game, amount], index) => (
            <View key={game ?? 'no-game'} style={styles.gameRow}>
              <View style={[styles.rank, { backgroundColor: colors.accentSoft }]}>
                <Text color={colors.accentText} weight="bold">{index + 1}</Text>
              </View>
              <View style={styles.gameName}>
                <Text weight="bold">{game ?? t('statistics.noGame')}</Text>
              </View>
              <Text>{format(amount)}</Text>
            </View>
          ))}
        </View>
      </View>
    </>
  );
}

interface StatisticCardProps {
  label: string;
  value: string;
}

function StatisticCard({ label, value }: StatisticCardProps) {
  const colors = useThemeColors();

  return (
    <View style={[styles.summaryCard, { backgroundColor: colors.accentSoft, borderColor: colors.accent }]}>
      <Text color={colors.accentText} size="sm" weight="bold">
        {label}
      </Text>
      <Text size="xl" weight="bold">
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
  },
  page: {
    width: '100%',
    maxWidth: 960,
    alignSelf: 'center',
    gap: 24,
    paddingHorizontal: 24,
    paddingTop: 32,
    paddingBottom: 32,
  },
  intro: {
    gap: 6,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  summaryCard: {
    flexGrow: 1,
    flexBasis: 220,
    gap: 8,
    padding: 20,
    borderWidth: 1,
    borderRadius: 18,
  },
  section: {
    gap: 12,
  },
  card: {
    gap: 18,
    padding: 20,
    borderWidth: 1,
    borderRadius: 18,
  },
  breakdownRow: {
    gap: 8,
  },
  rowLabel: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  track: {
    height: 10,
    overflow: 'hidden',
    borderRadius: 999,
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
  gameRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rank: {
    width: 34,
    height: 34,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
  },
  gameName: {
    flex: 1,
  },
  loginPrompt: {
    minHeight: 300,
    padding: 28,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: 18,
  },
  loginButton: {
    minHeight: 48,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
    borderRadius: 14,
  },
  pressed: {
    opacity: 0.72,
  },
});
