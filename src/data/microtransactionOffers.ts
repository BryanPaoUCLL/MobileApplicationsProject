import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

export type MicrotransactionOffer = {
  id: string;
  name: string;
  category: 'virtual_currency' | 'battle_pass' | 'daily_rewards_pass';
  amountMinor: number;
  currency: string;
  minorUnit: number;
  icon: ComponentProps<typeof Ionicons>['name'];
};

const genshinOffers: MicrotransactionOffer[] = [
  { id: 'welkin-moon', name: 'Blessing of the Welkin Moon', category: 'daily_rewards_pass', amountMinor: 499, currency: 'EUR', minorUnit: 2, icon: 'moon' },
  { id: 'gnostic-hymn', name: 'Gnostic Hymn', category: 'battle_pass', amountMinor: 999, currency: 'EUR', minorUnit: 2, icon: 'ribbon' },
  { id: 'gnostic-chorus', name: 'Gnostic Chorus', category: 'battle_pass', amountMinor: 1999, currency: 'EUR', minorUnit: 2, icon: 'trophy' },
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
    category: 'virtual_currency',
    amountMinor,
    currency: 'EUR',
    minorUnit: 2,
    icon: 'diamond',
  })),
];

const apexOffers: MicrotransactionOffer[] = [
  { quantity: 12500, amountMinor: 9999 },
  { quantity: 7200, amountMinor: 5999 },
  { quantity: 4600, amountMinor: 3999 },
  { quantity: 2250, amountMinor: 1999 },
  { quantity: 1000, amountMinor: 999 },
  { quantity: 500, amountMinor: 499 },
].map(({ quantity, amountMinor }): MicrotransactionOffer => ({
  id: `apex-coins-${quantity}`,
  name: `${quantity.toLocaleString('en-US')} Apex Coins`,
  category: 'virtual_currency',
  amountMinor,
  currency: 'EUR',
  minorUnit: 2,
  icon: 'cash-outline',
}));

const fortniteOffers: MicrotransactionOffer[] = [
  { quantity: 800, amountMinor: 899 },
  { quantity: 2400, amountMinor: 2299 },
  { quantity: 4500, amountMinor: 3699 },
  { quantity: 12500, amountMinor: 8999 },
].map(({ quantity, amountMinor }): MicrotransactionOffer => ({
  id: `v-bucks-${quantity}`,
  name: `${quantity.toLocaleString('en-US')} V-Bucks`,
  category: 'virtual_currency',
  amountMinor,
  currency: 'EUR',
  minorUnit: 2,
  icon: 'cash-outline',
}));

const honkaiOffers: MicrotransactionOffer[] = [
  ...[
    { quantity: 60, amountMinor: 99 },
    { quantity: 300, amountMinor: 599 },
    { quantity: 980, amountMinor: 1799 },
    { quantity: 1980, amountMinor: 3499 },
    { quantity: 3280, amountMinor: 5999 },
    { quantity: 6480, amountMinor: 9999 },
  ].map(({ quantity, amountMinor }): MicrotransactionOffer => ({
    id: `oneiric-shards-${quantity}`,
    name: `${quantity.toLocaleString('en-US')} Oneiric Shards`,
    category: 'virtual_currency',
    amountMinor,
    currency: 'EUR',
    minorUnit: 2,
    icon: 'diamond',
  })),
  { id: 'express-supply-pass', name: 'Express Supply Pass', category: 'daily_rewards_pass', amountMinor: 599, currency: 'EUR', minorUnit: 2, icon: 'ticket' },
  { id: 'nameless-glory', name: 'Nameless Glory', category: 'battle_pass', amountMinor: 999, currency: 'EUR', minorUnit: 2, icon: 'ribbon' },
  { id: 'nameless-medal', name: 'Nameless Medal', category: 'battle_pass', amountMinor: 2099, currency: 'EUR', minorUnit: 2, icon: 'medal' },
];

const offersByGame = new Map<string, readonly MicrotransactionOffer[]>([
  ['Apex Legends', apexOffers],
  ['Fortnite', fortniteOffers],
  ['Genshin Impact', genshinOffers],
  ['Honkai: Star Rail', honkaiOffers],
]);

export function getMicrotransactionOffers(gameName: string): readonly MicrotransactionOffer[] {
  return offersByGame.get(gameName) ?? [];
}
