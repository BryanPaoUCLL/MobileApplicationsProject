import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

export const appearanceOptions = ['system', 'light', 'dark'] as const;
type Appearance = (typeof appearanceOptions)[number];
const storageKey = 'lavish-gamers:appearance';

interface AppearanceState {
  appearance: Appearance;
  ready: boolean;
  saving: boolean;
  saveFailed: boolean;
  initialize: () => Promise<void>;
  setAppearance: (appearance: Appearance) => Promise<void>;
}

export const useAppearanceStore = create<AppearanceState>((set, get) => ({
  appearance: 'system',
  ready: false,
  saving: false,
  saveFailed: false,
  // Story_001: Restore a valid device preference or retain the system default.
  initialize: async () => {
    try {
      const stored = await AsyncStorage.getItem(storageKey);
      const appearance = appearanceOptions.find((option) => option === stored) ?? 'system';
      set({ appearance });
    } catch {
      set({ appearance: 'system' });
    } finally {
      set({ ready: true });
    }
  },
  // Story_001: Apply immediately and restore the previous choice if storage fails.
  setAppearance: async (appearance) => {
    const previous = get();
    if (!previous.ready || previous.saving) return;

    set({ appearance, saving: true, saveFailed: false });
    try {
      await AsyncStorage.setItem(storageKey, appearance);
    } catch {
      set({ appearance: previous.appearance, saveFailed: true });
    } finally {
      set({ saving: false });
    }
  },
}));
