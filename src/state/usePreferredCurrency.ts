import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { getPreferredCurrency, type PreferredCurrency } from '../services/profileService';

type CurrencyState =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; currency: PreferredCurrency };

export function usePreferredCurrency(userId?: string) {
  const [state, setState] = useState<CurrencyState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useFocusEffect(useCallback(() => {
    if (!userId) return;
    let active = true;
    setState({ status: 'loading' });
    void getPreferredCurrency(userId).then(
      (currency) => { if (active) setState({ status: 'ready', currency }); },
      () => { if (active) setState({ status: 'error' }); },
    );
    return () => { active = false; };
  }, [userId, attempt]));

  return {
    state,
    setCurrency: (currency: PreferredCurrency) => setState({ status: 'ready', currency }),
    retry: () => setAttempt((previous) => previous + 1),
  };
}
