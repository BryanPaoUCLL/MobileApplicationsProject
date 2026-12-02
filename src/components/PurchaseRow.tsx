import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { Purchase } from '../services/purchaseService';
import type { PurchaseRemoval } from '../state/usePurchases';
import { useThemeColors } from '../theme/theme';
import { formatCurrency } from '../utils/formatCurrency';
import { RemovePurchaseButton } from './RemovePurchaseButton';
import { Text } from './primitives/Text';

export function PurchaseRow({ purchase, convertedPrice, removal, onRemove, onOpenGame }: {
  purchase: Purchase;
  convertedPrice?: string;
  removal: PurchaseRemoval;
  onRemove: (id: string) => void;
  onOpenGame: (name: string) => void;
}) {
  const { t, i18n } = useTranslation();
  const colors = useThemeColors();
  const language = i18n.resolvedLanguage ?? 'en';
  const { gameName, productName, quantity, id } = purchase;

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Pressable
        accessibilityRole={gameName ? 'button' : undefined}
        accessibilityHint={gameName ? t('gameDetails.open', { name: gameName }) : undefined}
        onPress={gameName ? () => onOpenGame(gameName) : undefined}
        style={({ pressed }) => [styles.content, pressed && styles.pressed]}
      >
        <View style={[styles.gameInitial, { backgroundColor: colors.accentSoft }]}>
          <Text color={colors.accentText} weight="bold">{gameName?.charAt(0) ?? '—'}</Text>
        </View>
        <View style={styles.info}>
          <Text weight="bold">{quantity > 1 ? t('purchase.withQuantity', { quantity, item: productName }) : productName}</Text>
          <Text color={colors.mutedText} size="sm">
            {[gameName, t(`categories.${purchase.category}`, { defaultValue: purchase.category })].filter(Boolean).join(' · ')}
          </Text>
          <Text color={colors.mutedText} size="sm">{new Date(purchase.purchasedAt).toLocaleDateString(language)}</Text>
        </View>
        <View style={styles.price}>
          <Text weight="bold" align="right">
            {formatCurrency(purchase.amountMinor, purchase.currency, language, purchase.minorUnit)}
            {convertedPrice ? ` (${convertedPrice})` : null}
          </Text>
        </View>
      </Pressable>
      <RemovePurchaseButton
        item={productName}
        armed={removal.status === 'armed' && removal.id === id}
        removing={removal.status === 'removing' && removal.id === id}
        disabled={removal.status === 'removing'}
        onPress={() => onRemove(id)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { minHeight: 78, flexDirection: 'row', alignItems: 'center', gap: 4, paddingRight: 6, borderWidth: 1, borderRadius: 16 },
  content: {
    flex: 1, minWidth: 0, alignSelf: 'stretch', paddingVertical: 14, paddingLeft: 14,
    flexDirection: 'row', alignItems: 'center', gap: 10,
  },
  gameInitial: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 14 },
  info: { flex: 1, gap: 2 },
  price: { maxWidth: '45%' },
  pressed: { opacity: 0.72 },
});
