import { uuid } from 'expo-modules-core';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { MicrotransactionOffer } from '../data/microtransactionOffers';
import { listPurchaseCurrencies, recordMicrotransaction } from '../services/purchaseService';
import { useThemeColors } from '../theme/theme';
import { formatCurrency } from '../utils/formatCurrency';
import { InputField } from './primitives/InputField';
import { Text } from './primitives/Text';
import { StyledButton } from './StyledButton';

function localDate(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part, index) => String(part).padStart(index === 0 ? 4 : 2, '0')).join('-');
}

function parsePrice(value: string, minorUnit: number) {
  const match = /^(\d+)(?:[.,](\d+))?$/.exec(value.trim());
  if (!match) return NaN;
  const fraction = match[2] ?? '';
  return fraction.length <= minorUnit ? Number(match[1] + fraction.padEnd(minorUnit, '0')) : NaN;
}

export function PurchaseDetailsModal({ gameId, offer, onClose, onSaved }: {
  gameId: string;
  offer: MicrotransactionOffer;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { t, i18n } = useTranslation();
  const colors = useThemeColors();
  const [openedAt] = useState(() => new Date());
  const defaultPrice = (offer.amountMinor / 10 ** offer.minorUnit).toFixed(offer.minorUnit);
  const [date, setDate] = useState(() => localDate(openedAt));
  const [price, setPrice] = useState(defaultPrice);
  const [quantity, setQuantity] = useState('1');
  const [currency, setCurrency] = useState({ code: offer.currency, minor_unit: offer.minorUnit });
  const [currencies, setCurrencies] = useState<Awaited<ReturnType<typeof listPurchaseCurrencies>>>([]);
  const [currencyError, setCurrencyError] = useState(false);
  const [currencyAttempt, setCurrencyAttempt] = useState(0);
  const [saveError, setSaveError] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const submitting = useRef(false);
  const pendingIds = useRef(new Map<string, string>());

  useEffect(() => {
    let active = true;
    void listPurchaseCurrencies().then(
      (data) => { if (active) setCurrencies(data); },
      () => { if (active) setCurrencyError(true); },
    );
    return () => { active = false; };
  }, [currencyAttempt]);

  const dateValue = date.trim();
  const today = localDate(new Date());
  const purchaseDate = dateValue === localDate(openedAt) ? openedAt : new Date(`${dateValue}T00:00:00`);
  const validDate = /^\d{4}-\d{2}-\d{2}$/.test(dateValue) && dateValue <= today
    && Number.isFinite(purchaseDate.getTime()) && localDate(purchaseDate) === dateValue;
  const quantityNumber = /^\d+$/.test(quantity.trim()) ? Number(quantity) : NaN;
  const validQuantity = Number.isInteger(quantityNumber) && quantityNumber > 0 && quantityNumber <= 2147483647;
  const priceMinor = parsePrice(price, currency.minor_unit);
  const validPrice = Number.isSafeInteger(priceMinor) && priceMinor > 0;
  const total = priceMinor * quantityNumber;
  const validTotal = validPrice && validQuantity && Number.isSafeInteger(total);

  async function save() {
    if (submitting.current || !validDate || !validTotal) return;
    submitting.current = true;
    setIsSaving(true);
    setSaveError(false);
    try {
      const purchasedOn = purchaseDate.toISOString();
      const key = JSON.stringify([purchasedOn, total, currency.code, quantityNumber]);
      const purchaseId = pendingIds.current.get(key) ?? uuid.v4();
      pendingIds.current.set(key, purchaseId);
      await recordMicrotransaction({
        purchase_id: purchaseId,
        game_id: gameId,
        item_name: offer.name,
        amount_minor: total,
        currency_code: currency.code,
        purchased_on: purchasedOn,
        purchase_quantity: quantityNumber,
        purchase_category: offer.category,
      });
      onSaved();
    } catch {
      setSaveError(true);
    } finally {
      submitting.current = false;
      setIsSaving(false);
    }
  }

  function close() {
    if (!submitting.current) onClose();
  }

  return (
    <Modal visible transparent animationType="fade" onRequestClose={close}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
        <View accessibilityViewIsModal testID="purchase-details-modal"
          style={[styles.popup, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.fields}>
            <Text size="lg" weight="bold">{t('purchase.log')}</Text>
            <Text color={colors.mutedText}>{offer.name}</Text>
            <InputField label={t('purchase.date')} value={date} onChangeText={setDate}
              editable={!isSaving} testID="purchase-date" error={validDate ? undefined : t('purchase.invalidDate')} />
            <Text size="sm" weight="medium">{t('purchase.currency')}</Text>
            <View style={styles.currencies}>
              {(currencies.length ? currencies : [currency]).map((option) => {
                const selected = currency.code === option.code;
                return (
                  <Pressable key={option.code} accessibilityRole="button"
                    accessibilityState={{ selected, disabled: isSaving }} disabled={isSaving}
                    onPress={() => {
                      if (selected) return;
                      setCurrency(option);
                      setPrice(option.code === offer.currency ? defaultPrice : '');
                      setSaveError(false);
                    }}
                    style={[styles.currency, {
                      borderColor: selected ? colors.accent : colors.border,
                      backgroundColor: selected ? colors.accentSoft : colors.surface,
                    }]}>
                    <Text size="sm" weight={selected ? 'bold' : 'normal'}>{option.code}</Text>
                  </Pressable>
                );
              })}
            </View>
            {currencyError && (
              <Pressable accessibilityRole="button" onPress={() => {
                setCurrencyError(false);
                setCurrencyAttempt((attempt) => attempt + 1);
              }}>
                <Text color={colors.danger}>{t('purchase.currencyError')} {t('games.retry')}</Text>
              </Pressable>
            )}
            <InputField label={t('purchase.unitPrice', { currency: currency.code })} value={price} onChangeText={setPrice}
              editable={!isSaving} inputMode="decimal" testID="purchase-price"
              error={price !== '' && !validPrice ? t('purchase.invalidPrice') : undefined} />
            <InputField label={t('purchase.quantity')} value={quantity} onChangeText={setQuantity}
              editable={!isSaving} inputMode="numeric" testID="purchase-quantity"
              error={validQuantity ? undefined : t('purchase.invalidQuantity')} />
            {validTotal && (
              <Text weight="bold">{t('purchase.total', {
                price: formatCurrency(total, currency.code, i18n.resolvedLanguage ?? 'en', currency.minor_unit),
              })}</Text>
            )}
            {validPrice && validQuantity && !validTotal && <Text color={colors.danger}>{t('purchase.invalidPrice')}</Text>}
            {saveError && <View accessibilityRole="alert"><Text color={colors.danger}>{t('purchase.saveError')}</Text></View>}
            <StyledButton label={t('purchase.save')} onPress={() => void save()} isLoading={isSaving}
              disabled={!validDate || !validTotal} testID="confirm-purchase" />
            <StyledButton label={t('purchase.cancel')} onPress={close} variant="secondary" disabled={isSaving} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20, backgroundColor: '#0009' },
  popup: { width: '100%', maxWidth: 420, maxHeight: '95%', borderWidth: 1, borderRadius: 18 },
  fields: { padding: 18, gap: 12 },
  currencies: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  currency: { minHeight: 44, paddingHorizontal: 10, justifyContent: 'center', borderWidth: 1, borderRadius: 8 },
});
