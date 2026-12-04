import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import type { PreferredCurrency } from '../services/profileService';
import { useThemeColors } from '../theme/theme';
import { formatCurrency } from '../utils/formatCurrency';
import { Text } from './primitives/Text';

type ChartAmount = { purchase: { purchasedAt: string }; amountMinor: number };

const MONTHS_PER_RANGE = 12;
const PLOT_HEIGHT = 154;
const PLOT_PADDING = 8;

function monthNumber(date: Date) {
  return date.getFullYear() * 12 + date.getMonth();
}

function monthDate(month: number) {
  return new Date(Math.floor(month / 12), month % 12, 1);
}

export function MonthlySpendingChart({ amounts, currency }: {
  amounts: ChartAmount[];
  currency: PreferredCurrency;
}) {
  const { t, i18n } = useTranslation();
  const colors = useThemeColors();
  const [offset, setOffset] = useState(0);
  const [selectedMonth, setSelectedMonth] = useState<number>();
  const [plotWidth, setPlotWidth] = useState(0);
  const language = i18n.resolvedLanguage ?? 'en';
  const endMonth = monthNumber(new Date());
  const totals = useMemo(() => {
    const monthly = new Map<number, number>();
    for (const { purchase, amountMinor } of amounts) {
      const month = monthNumber(new Date(purchase.purchasedAt));
      if (Number.isFinite(month)) monthly.set(month, (monthly.get(month) ?? 0) + amountMinor);
    }
    return monthly;
  }, [amounts]);

  const earliest = [...totals.keys()].reduce((first, month) => Math.min(first, month), endMonth);
  const oldestOffset = Math.floor((endMonth - earliest) / MONTHS_PER_RANGE);
  const activeOffset = Math.min(offset, oldestOffset);
  const last = endMonth - activeOffset * MONTHS_PER_RANGE;
  const first = last - MONTHS_PER_RANGE + 1;
  const monthInView = selectedMonth !== undefined && selectedMonth >= first && selectedMonth <= last
    ? selectedMonth
    : last;
  const fullMonth = new Intl.DateTimeFormat(language, { month: 'long', year: 'numeric' });
  const shortMonth = new Intl.DateTimeFormat(language, { month: 'short' });
  const format = (amount: number) => formatCurrency(amount, currency.code, language, currency.minorUnit);
  const monthlyAmounts = Array.from({ length: MONTHS_PER_RANGE }, (_, index) => totals.get(first + index) ?? 0);
  const highestAmount = Math.max(...monthlyAmounts) || 2 * 10 ** currency.minorUnit;
  const axisStep = 10 ** Math.floor(Math.log10(Math.max(1, highestAmount / 2)));
  const ceiling = Math.ceil(highestAmount / (axisStep * 2)) * (axisStep * 2);
  const y = (amount: number) => PLOT_HEIGHT - PLOT_PADDING - amount / ceiling * (PLOT_HEIGHT - 2 * PLOT_PADDING);
  const points = monthlyAmounts.map((amount, index) => ({
    x: (index + 0.5) * plotWidth / MONTHS_PER_RANGE,
    y: y(amount),
  }));
  const ticks = [ceiling, ceiling / 2, 0];

  function changeRange(change: number) {
    setOffset(activeOffset + change);
    setSelectedMonth(undefined);
  }

  return (
    <View testID={`monthly-spending-${currency.code}`} style={[
      styles.card,
      { backgroundColor: colors.surface, borderColor: colors.border },
    ]}>
      <View style={styles.header}>
        <View style={styles.title}>
          <Text size="lg" weight="bold">{t('statistics.monthlySpending')}</Text>
          <Text size="sm" color={colors.mutedText}>
            {fullMonth.format(monthDate(first))} – {fullMonth.format(monthDate(last))}
          </Text>
        </View>
        {oldestOffset > 0 && (
          <View style={styles.rangeControls}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('statistics.earlierMonths')}
              disabled={activeOffset === oldestOffset}
              onPress={() => changeRange(1)}
              style={[styles.rangeButton, activeOffset === oldestOffset && styles.disabled]}
            >
              <Ionicons name="chevron-back" size={20} color={colors.accentText} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('statistics.laterMonths')}
              disabled={activeOffset === 0}
              onPress={() => changeRange(-1)}
              style={[styles.rangeButton, activeOffset === 0 && styles.disabled]}
            >
              <Ionicons name="chevron-forward" size={20} color={colors.accentText} />
            </Pressable>
          </View>
        )}
      </View>
      <View accessibilityLiveRegion="polite">
        <Text size="sm" color={colors.mutedText}>{fullMonth.format(monthDate(monthInView))}</Text>
        <Text size="xl" weight="bold">{format(totals.get(monthInView) ?? 0)}</Text>
      </View>
      <View style={styles.chart}>
        <View style={styles.axis} aria-hidden>
          {ticks.map((tick) => (
            <View key={tick} style={[styles.tickLabel, { top: y(tick) - 8 }]}>
              <Text size="sm" color={colors.mutedText} align="right">{format(tick)}</Text>
            </View>
          ))}
          <View style={styles.axisMeasure}><Text size="sm">{format(ceiling)}</Text></View>
        </View>
        <View style={styles.plot} onLayout={(event) => setPlotWidth(event.nativeEvent.layout.width)}>
          <View pointerEvents="none" style={StyleSheet.absoluteFill} aria-hidden>
            {ticks.map((tick) => (
              <View key={tick} style={[styles.gridLine, { top: y(tick), backgroundColor: colors.border }]} />
            ))}
            {plotWidth > 0 && points.map((point, index) => {
              const next = points[index + 1];
              if (!next) return null;
              const dx = next.x - point.x;
              const dy = next.y - point.y;
              const length = Math.hypot(dx, dy);
              return (
                <View key={index} style={[styles.segment, {
                  width: length,
                  left: (point.x + next.x - length) / 2,
                  top: (point.y + next.y) / 2 - 1,
                  backgroundColor: colors.accentText,
                  transform: [{ rotate: `${Math.atan2(dy, dx)}rad` }],
                }]} />
              );
            })}
            {plotWidth > 0 && points.map((point, index) => {
              const selected = first + index === monthInView;
              return <View key={index} style={[styles.dot, {
                left: point.x - 3.5,
                top: point.y - 3.5,
                backgroundColor: selected ? colors.accent : colors.accentText,
                borderColor: selected ? colors.accentText : colors.surface,
                transform: [{ scale: selected ? 1.65 : 1 }],
              }]} />;
            })}
          </View>
          <View style={styles.months} accessibilityRole="radiogroup" accessibilityLabel={t('statistics.monthlySpending')}>
            {monthlyAmounts.map((amount, index) => {
              const month = first + index;
              const date = monthDate(month);
              const compact = plotWidth < 420;
              const showLabel = !compact || index % 3 === 0 || index === MONTHS_PER_RANGE - 1;
              return (
                <Pressable
                  key={month}
                  accessibilityRole="radio"
                  accessibilityLabel={`${fullMonth.format(date)}, ${format(amount)}`}
                  aria-checked={month === monthInView}
                  onPress={() => setSelectedMonth(month)}
                  style={styles.month}
                >
                  {showLabel && (
                    <View style={compact && styles.compactMonthLabel}>
                      <Text size="sm" align="center" numberOfLines={1} color={colors.mutedText}>
                        {shortMonth.format(date)}
                      </Text>
                    </View>
                  )}
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: 16, padding: 16, borderRadius: 18, borderWidth: 1 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  title: { flex: 1, gap: 4 },
  rangeControls: { flexDirection: 'row' },
  rangeButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  disabled: { opacity: 0.35 },
  chart: { flexDirection: 'row', gap: 8 },
  axis: { maxWidth: '36%', alignSelf: 'stretch' },
  axisMeasure: { opacity: 0 },
  tickLabel: { position: 'absolute', right: 0 },
  plot: { flex: 1, minWidth: 0 },
  gridLine: { position: 'absolute', left: 0, right: 0, height: StyleSheet.hairlineWidth },
  segment: { position: 'absolute', height: 2 },
  dot: { position: 'absolute', width: 7, height: 7, borderRadius: 4, borderWidth: 1 },
  months: { flexDirection: 'row', height: PLOT_HEIGHT + 22 },
  month: { flex: 1, minWidth: 0, paddingTop: PLOT_HEIGHT + 4 },
  compactMonthLabel: { position: 'absolute', top: PLOT_HEIGHT + 4, left: -12, right: -12 },
});
