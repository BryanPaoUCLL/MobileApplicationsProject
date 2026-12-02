import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { getExchangeRates } from '../services/exchangeRateService';

type RatesState =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; rates: Awaited<ReturnType<typeof getExchangeRates>> };

export function useExchangeRates(needed: boolean) {
  const [state, setState] = useState<RatesState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useFocusEffect(useCallback(() => {
    if (!needed) return;
    const request = new AbortController();
    let active = true;
    const timeout = setTimeout(() => request.abort(), 8000);
    setState({ status: 'loading' });
    void getExchangeRates(request.signal).then(
      (rates) => { if (active) setState({ status: 'ready', rates }); },
      () => { if (active) setState({ status: 'error' }); },
    ).finally(() => clearTimeout(timeout));

    return () => {
      active = false;
      clearTimeout(timeout);
      request.abort();
    };
  }, [needed, attempt]));

  return { state, retry: () => setAttempt((previous) => previous + 1) };
}
