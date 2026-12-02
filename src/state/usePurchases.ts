import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { deletePurchase, listPurchases, type Purchase } from '../services/purchaseService';

type PurchaseState =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; purchases: Purchase[]; recentPurchases: Purchase[] };

export type PurchaseRemoval =
  | { status: 'idle' | 'error' }
  | { status: 'armed' | 'removing'; id: string };

export function usePurchases(userId?: string, scope: 'overview' | 'history' | { gameId: string } = 'overview') {
  const gameId = typeof scope === 'object' ? scope.gameId : undefined;
  const isOverview = scope === 'overview';
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<PurchaseState>({ status: 'loading' });
  const [removal, setRemoval] = useState<PurchaseRemoval>({ status: 'idle' });
  const deleting = useRef(false);
  const deletedIds = useRef(new Set<string>());
  const refresh = () => {
    setState({ status: 'loading' });
    setRevision((value) => value + 1);
  };

  useFocusEffect(useCallback(() => {
    if (!userId) return;
    let active = true;
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const purchasesRequest = listPurchases(userId, gameId ? { gameId } : isOverview ? { since } : { all: true });
    const recentRequest = isOverview ? listPurchases(userId, { limit: 5 }) : Promise.resolve([]);
    void Promise.all([purchasesRequest, recentRequest]).then(
      ([purchases, recentPurchases]) => {
        const isCurrent = ({ id }: Purchase) => !deletedIds.current.has(id);
        if (active) setState({
          status: 'ready',
          purchases: purchases.filter(isCurrent),
          recentPurchases: recentPurchases.filter(isCurrent),
        });
      },
      () => { if (active) setState({ status: 'error' }); },
    );
    return () => { active = false; };
  }, [userId, gameId, isOverview, revision]));

  useFocusEffect(useCallback(() => () => {
    setRemoval((previous) => previous.status === 'armed' ? { status: 'idle' } : previous);
  }, []));

  useEffect(() => {
    if (removal.status !== 'armed') return;
    const timer = setTimeout(() => setRemoval((previous) => (
      previous === removal ? { status: 'idle' } : previous
    )), 5000);
    return () => clearTimeout(timer);
  }, [removal]);

  async function remove(purchaseId: string) {
    if (!userId || deleting.current) return;
    if (removal.status !== 'armed' || removal.id !== purchaseId) {
      setRemoval({ status: 'armed', id: purchaseId });
      return;
    }

    deleting.current = true;
    setRemoval({ status: 'removing', id: purchaseId });
    try {
      await deletePurchase(userId, purchaseId);
      deletedIds.current.add(purchaseId);
      setState((previous) => previous.status === 'ready'
        ? {
          status: 'ready',
          purchases: previous.purchases.filter(({ id }) => id !== purchaseId),
          recentPurchases: previous.recentPurchases.filter(({ id }) => id !== purchaseId),
        }
        : previous);
      if (isOverview) setRevision((value) => value + 1);
      setRemoval({ status: 'idle' });
    } catch {
      setRemoval({ status: 'error' });
    } finally {
      deleting.current = false;
    }
  }

  return { state, refresh, removal, remove };
}
