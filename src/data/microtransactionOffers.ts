import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

export type MicrotransactionOffer = {
  id: string;
  name: string;
  amountMinor: number;
  currency: string;
  minorUnit: number;
  icon: ComponentProps<typeof Ionicons>['name'];
  webBonus?: { baseAmount: number; bonusAmount: number };
  includedBonus?: { amount: number; extraPercent: number };
};

const genshinOffers: MicrotransactionOffer[] = [
  { id: 'welkin-moon', name: 'Blessing of the Welkin Moon', amountMinor: 499, currency: 'EUR', minorUnit: 2, icon: 'moon' },
  { id: 'gnostic-hymn', name: 'Gnostic Hymn', amountMinor: 999, currency: 'EUR', minorUnit: 2, icon: 'ribbon' },
  { id: 'gnostic-chorus', name: 'Gnostic Chorus', amountMinor: 1999, currency: 'EUR', minorUnit: 2, icon: 'trophy' },
  ...[
    { quantity: 60, amountMinor: 99 },
    { quantity: 300, amountMinor: 499 },
    { quantity: 980, amountMinor: 1499 },
    { quantity: 1980, amountMinor: 2999 },
    { quantity: 3280, amountMinor: 4999 },
    { quantity: 6480, amountMinor: 9999 },
  ].map(({ quantity, amountMinor }): MicrotransactionOffer => ({
    id: `genesis-crystals-${quantity}`,
    name: `${quantity} Genesis Crystals`,
    amountMinor,
    currency: 'EUR',
    minorUnit: 2,
    icon: 'diamond',
  })),
];

const apexOffers: MicrotransactionOffer[] = [
  { quantity: 12500, amountMinor: 9999, bonus: 1000 },
  { quantity: 7200, amountMinor: 5999, bonus: 500 },
  { quantity: 4600, amountMinor: 3999, bonus: 250 },
  { quantity: 2250, amountMinor: 1999, bonus: 100 },
  { quantity: 1000, amountMinor: 999, bonus: 0 },
  { quantity: 500, amountMinor: 499, bonus: 0 },
].map(({ quantity, amountMinor, bonus }) => ({
  id: `apex-coins-${quantity}`,
  name: `${quantity.toLocaleString('en-US')} Apex Coins`,
  amountMinor,
  currency: 'EUR',
  minorUnit: 2,
  icon: 'cash-outline',
  ...(bonus > 0 && { webBonus: { baseAmount: quantity - bonus, bonusAmount: bonus } }),
}));

const fortniteOffers: MicrotransactionOffer[] = [
  { quantity: 800, amountMinor: 899 },
  { quantity: 2400, amountMinor: 2299, includedBonus: { amount: 350, extraPercent: 17 } },
  { quantity: 4500, amountMinor: 3699, includedBonus: { amount: 1200, extraPercent: 36 } },
  { quantity: 12500, amountMinor: 8999, includedBonus: { amount: 4450, extraPercent: 56 } },
].map(({ quantity, amountMinor, includedBonus }) => ({
  id: `v-bucks-${quantity}`,
  name: `${quantity.toLocaleString('en-US')} V-Bucks`,
  amountMinor,
  currency: 'EUR',
  minorUnit: 2,
  icon: 'cash-outline',
  includedBonus,
}));

const offersByGame = new Map<string, readonly MicrotransactionOffer[]>([
  ['Apex Legends', apexOffers],
  ['Fortnite', fortniteOffers],
  ['Genshin Impact', genshinOffers],
]);

export function getMicrotransactionOffers(gameName: string): readonly MicrotransactionOffer[] {
  return offersByGame.get(gameName) ?? [];
}
