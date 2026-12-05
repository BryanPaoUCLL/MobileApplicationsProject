import { router } from 'expo-router';
import { SectionList, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppHeader } from '../../src/components/AppHeader';
import { PurchaseRow } from '../../src/components/PurchaseRow';
import { Screen } from '../../src/components/primitives/Screen';
import { Spinner } from '../../src/components/primitives/Spinner';
import { Text } from '../../src/components/primitives/Text';
import { SpendingTabBar } from '../../src/components/SpendingTabBar';
import { StyledButton } from '../../src/components/StyledButton';
import { convertPurchase } from '../../src/services/exchangeRateService';
import type { Purchase } from '../../src/services/purchaseService';
import { useAuthStore } from '../../src/state/useAuthStore';
import { useExchangeRates } from '../../src/state/useExchangeRates';
import { usePreferredCurrency } from '../../src/state/usePreferredCurrency';
import { usePurchases } from '../../src/state/usePurchases';
import { useThemeColors } from '../../src/theme/theme';
import { formatCurrency } from '../../src/utils/formatCurrency';

function groupByMonth(purchases: Purchase[], language: string) {
  const currentYear = new Date().getFullYear();
  const monthOnly = new Intl.DateTimeFormat(language, { month: 'long' });
  const monthAndYear = new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric' });
  const groups = new Map<string, { key: string; title: string; data: Purchase[] }>();

  for (const purchase of purchases) {
    const date = new Date(purchase.purchasedAt);
    const year = date.getFullYear();
    const key = `${year}-${date.getMonth()}`;
    let group = groups.get(key);
    if (!group) {
      const month = (year === currentYear ? monthOnly : monthAndYear).format(date);
      group = { key, title: month.charAt(0).toLocaleUpperCase(language) + month.slice(1), data: [] };
      groups.set(key, group);
    }
    group.data.push(purchase);
  }
  return [...groups.values()];
}

export default function HistoryScreen() {
  const userId = useAuthStore((state) => state.user?.id);
  return <HistoryContent key={userId ?? 'guest'} userId={userId} />;
}

function HistoryContent({ userId }: { userId?: string }) {
  const { t, i18n } = useTranslation();
  const colors = useThemeColors();
  const { state, refresh, removal, remove } = usePurchases(userId, 'all');
  const purchases = state.status === 'ready' ? state.purchases : [];
  const language = i18n.resolvedLanguage ?? 'en';
  const preference = usePreferredCurrency(userId);
  const preferred = preference.state.status === 'ready' ? preference.state.currency : undefined;
  const exchange = useExchangeRates(Boolean(preferred && purchases.some(({ currency }) => currency !== preferred.code)));
  const rates = exchange.state.status === 'ready' ? exchange.state.rates : undefined;

  return (
    <Screen padding="none" scrollable={false}>
      <AppHeader authenticated={Boolean(userId)} />
      <SectionList
        testID="history-purchases"
        style={styles.list}
        contentContainerStyle={styles.page}
        sections={groupByMonth(purchases, language)}
        stickySectionHeadersEnabled={false}
        keyExtractor={(purchase) => purchase.id}
        ListHeaderComponent={(
          <View style={styles.header}>
            <Text size="xl" weight="bold">{t('history.title')}</Text>
            {removal.status === 'error' && (
              <View accessibilityRole="alert"><Text color={colors.danger}>{t('purchase.removeError')}</Text></View>
            )}
          </View>
        )}
        ListEmptyComponent={(
          !userId ? (
            <View style={styles.message}>
              <Text color={colors.mutedText}>{t('history.loginPrompt')}</Text>
              <StyledButton label={t('common.login')} onPress={() => router.navigate('/login')} />
            </View>
          ) : state.status === 'loading' ? <Spinner color={colors.accentText} /> : (
            <View style={styles.message}>
              {state.status === 'error' ? (
                <>
                  <Text color={colors.danger}>{t('purchase.loadError')}</Text>
                  <StyledButton label={t('games.retry')} variant="secondary" onPress={refresh} />
                </>
              ) : (
                <>
                  <Text color={colors.mutedText}>{t('overview.noPurchases')}</Text>
                  <StyledButton label={t('navigation.games')} variant="secondary" onPress={() => router.navigate('/games')} />
                </>
              )}
            </View>
          )
        )}
        renderSectionHeader={({ section }) => (
          <View accessibilityRole="header" testID="history-month" style={styles.monthHeader}>
            <Text size="lg" weight="bold">{section.title}</Text>
          </View>
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item }) => {
          const converted = preferred ? convertPurchase(item, preferred, rates) : null;
          return (
            <PurchaseRow
              purchase={item}
              convertedPrice={preferred && item.currency !== preferred.code && converted !== null
                ? formatCurrency(converted, preferred.code, language, preferred.minorUnit)
                : undefined}
              removal={removal}
              onRemove={(id) => void remove(id)}
              onOpenGame={(name) => router.navigate({ pathname: '/game', params: { name, from: 'history' } })}
            />
          );
        }}
      />
      <SpendingTabBar activeTab="history" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { flex: 1 },
  page: { width: '100%', maxWidth: 960, alignSelf: 'center', paddingHorizontal: 24, paddingVertical: 32 },
  header: { gap: 12, marginBottom: 12 },
  monthHeader: { marginTop: 16, marginBottom: 8 },
  message: { gap: 12 },
  separator: { height: 10 },
});
