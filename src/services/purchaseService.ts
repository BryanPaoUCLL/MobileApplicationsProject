import { getSupabaseClient } from '../lib/supabase';
import type { Database } from '../types/database';

export type Purchase = {
  id: string;
  gameName: string | null;
  productName: string;
  category: string;
  amountMinor: number;
  quantity: number;
  currency: string;
  minorUnit: number;
  purchasedAt: string;
};

export async function listPurchaseCurrencies() {
  const { data, error } = await getSupabaseClient()
    .from('currencies').select('code, minor_unit').eq('is_enabled', true).order('code');
  if (error) throw error;
  return data;
}

type PurchaseScope = { gameId: string } | { since: string } | { limit: number } | { all: true };

export async function listPurchases(userId: string, scope: PurchaseScope): Promise<Purchase[]> {
  const pageSize = 'limit' in scope ? scope.limit : 100;
  const query = getSupabaseClient().from('purchases').select(
    'id, amount_minor, quantity, purchased_at, currencies!inner(code, minor_unit), products!inner(name, category_slug, games(name))',
  ).eq('user_id', userId)
    .order('purchased_at', { ascending: false })
    .order('created_at', { ascending: false })
    .order('id', { ascending: false });

  if ('gameId' in scope) query.eq('products.game_id', scope.gameId);
  if ('since' in scope) query.gte('purchased_at', scope.since);

  const purchases: Purchase[] = [];
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await query.range(offset, offset + pageSize - 1);
    if (error) throw error;

    for (const row of data) {
      purchases.push({
        id: row.id,
        gameName: row.products.games?.name ?? null,
        productName: row.products.name,
        category: row.products.category_slug,
        amountMinor: row.amount_minor,
        quantity: row.quantity,
        currency: row.currencies.code,
        minorUnit: row.currencies.minor_unit,
        purchasedAt: row.purchased_at,
      });
    }

    if ('limit' in scope || data.length < pageSize) return purchases;
  }
}

export async function recordMicrotransaction(
  purchase: Database['public']['Functions']['record_microtransaction']['Args'],
) {
  const { error } = await getSupabaseClient().rpc('record_microtransaction', purchase);
  if (error) throw error;
}

export async function deletePurchase(userId: string, purchaseId: string) {
  const { error } = await getSupabaseClient()
    .from('purchases')
    .delete()
    .eq('user_id', userId)
    .eq('id', purchaseId);
  if (error) throw error;
}

