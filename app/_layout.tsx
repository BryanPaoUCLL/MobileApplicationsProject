import { DarkTheme, DefaultTheme, ThemeProvider } from '@react-navigation/native';
import { startTransition, useEffect } from 'react';
import { Slot } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useLocales } from 'expo-localization';
import { setBackgroundColorAsync } from 'expo-system-ui';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useAuthStore } from '../src/state/useAuthStore';
import { useAppearanceStore } from '../src/state/useAppearanceStore';
import { useLanguageStore } from '../src/state/useLanguageStore';
import { getThemeColors, useAppColorScheme } from '../src/theme/theme';
import i18n, { getSupportedLanguage } from '../src/i18n';

export default function RootLayout() {
  const initializeAuth = useAuthStore((state) => state.initialize);
  const initializeAppearance = useAppearanceStore((state) => state.initialize);
  const initializeLanguage = useLanguageStore((state) => state.initialize);
  const languagePreference = useLanguageStore((state) => state.preference);
  const languageReady = useLanguageStore((state) => state.ready);
  const colorScheme = useAppColorScheme();
  const isDark = colorScheme === 'dark';
  const colors = getThemeColors(colorScheme);
  const baseTheme = isDark ? DarkTheme : DefaultTheme;
  const locales = useLocales();
  const language = languagePreference === 'system'
    ? getSupportedLanguage(locales[0]?.languageCode ?? null)
    : languagePreference;

  useEffect(() => {
    void initializeAuth();
  }, [initializeAuth]);

  useEffect(() => {
    void initializeAppearance();
  }, [initializeAppearance]);

  useEffect(() => {
    void initializeLanguage();
  }, [initializeLanguage]);

  useEffect(() => {
    void setBackgroundColorAsync(colors.background).catch(() => undefined);
  }, [colors.background]);

  useEffect(() => {
    if (!languageReady) return;
    startTransition(() => {
      if (i18n.resolvedLanguage !== language) void i18n.changeLanguage(language);
      if (Platform.OS === 'web') document.documentElement.lang = language;
    });
  }, [language, languageReady]);

  useEffect(() => {
    if (Platform.OS !== 'web' || !('serviceWorker' in navigator)) {
      return;
    }

    if (__DEV__) {
      void navigator.serviceWorker.getRegistrations().then(async (registrations) => {
        await Promise.all(registrations.map((registration) => registration.unregister()));

        if ('caches' in window) {
          const cacheNames = await caches.keys();
          await Promise.all(
            cacheNames
              .filter((cacheName) => cacheName.startsWith('lavish-gamers-'))
              .map((cacheName) => caches.delete(cacheName)),
          );
        }
      });

      return;
    }

    const registerServiceWorker = () => {
      void navigator.serviceWorker.register('/service-worker.js').catch(() => undefined);
    };

    if (document.readyState === 'complete') {
      registerServiceWorker();
      return;
    }

    window.addEventListener('load', registerServiceWorker);

    return () => window.removeEventListener('load', registerServiceWorker);
  }, []);

  return (
    <SafeAreaProvider style={{ backgroundColor: colors.background }}>
      <ThemeProvider value={{
        ...baseTheme,
        colors: {
          ...baseTheme.colors,
          background: colors.background,
          card: colors.surface,
          text: colors.text,
          border: colors.border,
        },
      }}>
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <Slot />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
