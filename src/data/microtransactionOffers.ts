import type { ComponentProps } from 'react';
import type { Ionicons } from '@expo/vector-icons';

export type MicrotransactionOffer = {
  id: string;
  name: string;
  category: 'virtual_currency' | 'battle_pass' | 'daily_rewards_pass' | 'subscription' | 'dlc' | 'cosmetic';
  amountMinor: number;
  currency: string;
  minorUnit: number;
  icon: ComponentProps<typeof Ionicons>['name'];
  billingPeriod?: 'month';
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

function currencyOffers(
  idPrefix: string,
  unit: string,
  packs: readonly { quantity: number; amountMinor: number }[],
): MicrotransactionOffer[] {
  return packs.map(({ quantity, amountMinor }) => ({
    id: `${idPrefix}-${quantity}`,
    name: `${quantity.toLocaleString('en-US')} ${unit}`,
    category: 'virtual_currency',
    amountMinor,
    currency: 'EUR',
    minorUnit: 2,
    icon: 'cash-outline',
  }));
}

const apexOffers = currencyOffers('apex-coins', 'Apex Coins', [
  { quantity: 12500, amountMinor: 9999 },
  { quantity: 7200, amountMinor: 5999 },
  { quantity: 4600, amountMinor: 3999 },
  { quantity: 2250, amountMinor: 1999 },
  { quantity: 1000, amountMinor: 999 },
  { quantity: 500, amountMinor: 499 },
]);

const fortniteOffers = currencyOffers('v-bucks', 'V-Bucks', [
  { quantity: 800, amountMinor: 899 },
  { quantity: 2400, amountMinor: 2299 },
  { quantity: 4500, amountMinor: 3699 },
  { quantity: 12500, amountMinor: 8999 },
]);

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
  ['Fortnite', [
    { id: 'fortnite-crew', name: 'Fortnite Crew', category: 'subscription', amountMinor: 1199, currency: 'EUR', minorUnit: 2, icon: 'calendar-outline', billingPeriod: 'month' },
    ...fortniteOffers,
  ]],
  ['Genshin Impact', genshinOffers],
  ['Honkai: Star Rail', honkaiOffers],
  ['League of Legends', currencyOffers('riot-points', 'RP', [
    { quantity: 575, amountMinor: 499 },
    { quantity: 1380, amountMinor: 1099 },
    { quantity: 2800, amountMinor: 2199 },
  ])],
  ['Minecraft', [
    { id: 'marketplace-pass', name: 'Marketplace Pass', category: 'subscription', amountMinor: 399, currency: 'EUR', minorUnit: 2, icon: 'calendar-outline', billingPeriod: 'month' },
    { id: 'realms-plus', name: 'Realms Plus', category: 'subscription', amountMinor: 799, currency: 'EUR', minorUnit: 2, icon: 'calendar-outline', billingPeriod: 'month' },
    { id: 'plastic-texture-pack', name: 'Plastic Texture Pack', category: 'dlc', amountMinor: 299, currency: 'EUR', minorUnit: 2, icon: 'layers-outline' },
    { id: 'skin-pack-1', name: 'Skin Pack 1', category: 'cosmetic', amountMinor: 199, currency: 'EUR', minorUnit: 2, icon: 'shirt-outline' },
    ...currencyOffers('minecoins', 'Minecoins', [
      { quantity: 1720, amountMinor: 999 },
      { quantity: 3500, amountMinor: 1999 },
      { quantity: 8800, amountMinor: 4999 },
    ]),
  ]],
  ['Overwatch 2', [
    { id: 'ultimate-battle-pass-2026-season-5', name: 'Ultimate Battle Pass Bundle (2026 Season 5)', category: 'battle_pass', amountMinor: 3999, currency: 'EUR', minorUnit: 2, icon: 'trophy' },
    ...currencyOffers('overwatch-coins', 'Overwatch Coins', [
      { quantity: 500, amountMinor: 499 },
      { quantity: 1000, amountMinor: 999 },
      { quantity: 2000, amountMinor: 1999 },
    ]),
  ]],
  ['Roblox', currencyOffers('robux', 'Robux', [
    { quantity: 400, amountMinor: 599 },
    { quantity: 800, amountMinor: 1199 },
    { quantity: 1700, amountMinor: 2399 },
    { quantity: 4500, amountMinor: 5999 },
    { quantity: 10000, amountMinor: 11999 },
    { quantity: 22500, amountMinor: 23999 },
  ])],
  ['Valorant', currencyOffers('valorant-points', 'VALORANT Points', [
    { quantity: 475, amountMinor: 499 },
    { quantity: 1000, amountMinor: 999 },
    { quantity: 2050, amountMinor: 1999 },
  ])],
]);

export function getMicrotransactionOffers(gameName: string): readonly MicrotransactionOffer[] {
  return offersByGame.get(gameName) ?? [];
}
