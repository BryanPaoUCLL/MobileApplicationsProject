import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { listPurchases, type Purchase } from '../services/purchaseService';

type PurchaseState =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; purchases: Purchase[] };

export function usePurchases(userId?: string, gameId?: string) {
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState<PurchaseState>({ status: 'loading' });
  const refresh = () => {
    setState({ status: 'loading' });
    setRevision((value) => value + 1);
  };

  useFocusEffect(useCallback(() => {
    if (!userId) return;
    let active = true;
    void listPurchases(userId, gameId).then(
      (purchases) => { if (active) setState({ status: 'ready', purchases }); },
      () => { if (active) setState({ status: 'error' }); },
    );
    return () => { active = false; };
  }, [userId, gameId, revision]));

  return { state, refresh };
}
