import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { getMicrotransactionOffers, type MicrotransactionOffer } from '../data/microtransactionOffers';
import { usePurchases } from '../state/usePurchases';
import { useThemeColors } from '../theme/theme';
import { formatCurrency } from '../utils/formatCurrency';
import { PurchaseDetailsModal } from './PurchaseDetailsModal';
import { RemovePurchaseButton } from './RemovePurchaseButton';
import { Spinner } from './primitives/Spinner';
import { Text } from './primitives/Text';
import { StyledButton } from './StyledButton';

export function GameMicrotransactions({ userId, gameId, gameName }: {
  userId?: string;
  gameId: string;
  gameName: string;
}) {
  const { t, i18n } = useTranslation();
  const { width } = useWindowDimensions();
  const colors = useThemeColors();
  const language = i18n.resolvedLanguage ?? 'en';
  const { state, refresh, removal, remove } = usePurchases(userId, { gameId });
  const [selectedOffer, setSelectedOffer] = useState<MicrotransactionOffer>();
  const [lastSavedOfferId, setLastSavedOfferId] = useState<string>();
  const offers = getMicrotransactionOffers(gameName);
  const cardWidth = width >= 760 ? '32%' : width >= 360 ? '48%' : '100%';

  const cardColors = { backgroundColor: colors.surface, borderColor: colors.border };

  return (
    <View style={styles.section}>
      <Text size="lg" weight="bold">{t('gameDetails.microtransactions')}</Text>
      {offers.length === 0 ? (
        <Text color={colors.mutedText}>{t('gameDetails.noOffers')}</Text>
      ) : (
        <>
          <Text color={colors.mutedText}>{t('gameDetails.referencePrices')}</Text>
          <View style={styles.grid}>
            {offers.map((offer) => {
              const amount = formatCurrency(offer.amountMinor, offer.currency, language, offer.minorUnit);
              const price = offer.billingPeriod === 'month' ? t('gameDetails.monthlyPrice', { amount }) : amount;
              const action = t(userId ? 'purchase.log' : 'purchase.loginToLog');

              return (
                <View key={offer.id} testID={`offer-${offer.id}`} style={[styles.offer, cardColors, { width: cardWidth }]}>
                  <View accessible={false} importantForAccessibility="no-hide-descendants"
                    style={[styles.artwork, { backgroundColor: colors.accentSoft }]}>
                    <View style={[styles.halo, { borderColor: colors.accentText }]} />
                    <Ionicons name={offer.icon} size={44} color={colors.accentText} />
                  </View>
                  <View style={styles.offerBody}>
                    <Text weight="bold">{offer.name}</Text>
                    <Text size="sm" color={colors.mutedText}>{t(`categories.${offer.category}`)}</Text>
                    <Text size="lg" weight="bold" color={colors.accentText}>{price}</Text>
                    <View style={styles.offerAction}>
                      {lastSavedOfferId === offer.id && (
                        <View accessibilityLiveRegion="polite">
                          <Text size="sm" color={colors.mutedText}>{t('purchase.logged')}</Text>
                        </View>
                      )}
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`${action}. ${offer.name}. ${price}`}
                        onPress={() => userId ? setSelectedOffer(offer) : router.navigate('/login')}
                        style={({ pressed }) => [styles.logButton, {
                          backgroundColor: pressed ? colors.accentPressed : colors.accent,
                        }]}
                      >
                        <Text size="sm" align="center" weight="bold" color={colors.buttonText}>{action}</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        </>
      )}
      {userId && (
        <View style={styles.history}>
          <Text size="lg" weight="bold">{t('gameDetails.purchaseHistory')}</Text>
          {removal.status === 'error' && (
            <View accessibilityRole="alert"><Text color={colors.danger}>{t('purchase.removeError')}</Text></View>
          )}
          {state.status === 'loading' && <Spinner color={colors.accentText} />}
          {state.status === 'error' && (
            <>
              <Text color={colors.danger}>{t('purchase.loadError')}</Text>
              <StyledButton variant="secondary" label={t('games.retry')} onPress={refresh} />
            </>
          )}
          {state.status === 'ready' && (
            state.purchases.length === 0 ? (
              <Text color={colors.mutedText}>{t('gameDetails.noPurchases')}</Text>
            ) : state.purchases.map((purchase) => (
              <View key={purchase.id} style={[styles.historyRow, cardColors]}>
                <View style={styles.item}>
                  <Text weight="bold">
                    {purchase.quantity > 1
                      ? t('purchase.withQuantity', { quantity: purchase.quantity, item: purchase.productName })
                      : purchase.productName}
                  </Text>
                  <Text size="sm" color={colors.mutedText}>
                    {t(`categories.${purchase.category}`, { defaultValue: purchase.category })}
                    {' · '}{new Date(purchase.purchasedAt).toLocaleDateString(language)}
                  </Text>
                </View>
                <Text weight="bold">
                  {formatCurrency(purchase.amountMinor, purchase.currency, language, purchase.minorUnit)}
                </Text>
                <RemovePurchaseButton
                  item={purchase.productName}
                  armed={removal.status === 'armed' && removal.id === purchase.id}
                  removing={removal.status === 'removing' && removal.id === purchase.id}
                  disabled={removal.status === 'removing'}
                  onPress={() => void remove(purchase.id)}
                />
              </View>
            ))
          )}
        </View>
      )}
      {selectedOffer && (
        <PurchaseDetailsModal
          gameId={gameId}
          offer={selectedOffer}
          onClose={() => setSelectedOffer(undefined)}
          onSaved={() => {
            setLastSavedOfferId(selectedOffer.id);
            setSelectedOffer(undefined);
            refresh();
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 12 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  offer: { borderWidth: 1, borderRadius: 16, overflow: 'hidden' },
  artwork: { height: 94, alignItems: 'center', justifyContent: 'center' },
  halo: { position: 'absolute', width: 72, height: 72, borderRadius: 36, borderWidth: 1, opacity: 0.3 },
  offerBody: { flex: 1, padding: 12, gap: 6 },
  offerAction: { marginTop: 'auto', paddingTop: 6, gap: 6 },
  logButton: { minHeight: 44, padding: 8, justifyContent: 'center', alignItems: 'center', borderRadius: 10 },
  history: { gap: 10, paddingTop: 12 },
  historyRow: { padding: 16, borderRadius: 16, borderWidth: 1, gap: 12, flexDirection: 'row', alignItems: 'center' },
  item: { flex: 1, gap: 4 },
});
