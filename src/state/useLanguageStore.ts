import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import type { SupportedLanguage } from '../i18n';

type LanguagePreference = 'system' | SupportedLanguage;

export const languageOptions = ['system', 'en', 'nl'] as const satisfies readonly LanguagePreference[];
const storageKey = 'lavish-gamers:language';

interface LanguageState {
  preference: LanguagePreference;
  ready: boolean;
  saving: boolean;
  saveFailed: boolean;
  initialize: () => Promise<void>;
  setPreference: (preference: LanguagePreference) => Promise<void>;
}

export const useLanguageStore = create<LanguageState>((set, get) => ({
  preference: 'system',
  ready: false,
  saving: false,
  saveFailed: false,
  initialize: async () => {
    try {
      const saved = await AsyncStorage.getItem(storageKey);
      set({ preference: languageOptions.find((option) => option === saved) ?? 'system' });
    } catch {
      set({ preference: 'system' });
    } finally {
      set({ ready: true });
    }
  },
  setPreference: async (preference) => {
    const previous = get();
    if (!previous.ready || previous.saving || previous.preference === preference) return;

    set({ preference, saving: true, saveFailed: false });
    try {
      await AsyncStorage.setItem(storageKey, preference);
    } catch {
      set({ preference: previous.preference, saveFailed: true });
    } finally {
      set({ saving: false });
    }
  },
}));
