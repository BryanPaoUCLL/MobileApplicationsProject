import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppHeader } from '../../src/components/AppHeader';
import { InputField } from '../../src/components/primitives/InputField';
import { Screen } from '../../src/components/primitives/Screen';
import { Spinner } from '../../src/components/primitives/Spinner';
import { Text } from '../../src/components/primitives/Text';
import { StyledButton } from '../../src/components/StyledButton';
import { getDisplayName, isValidDisplayName, updateDisplayName, updatePreferredCurrency } from '../../src/services/profileService';
import { listPurchaseCurrencies } from '../../src/services/purchaseService';
import { appearanceOptions, useAppearanceStore } from '../../src/state/useAppearanceStore';
import { useAuthStore } from '../../src/state/useAuthStore';
import { languageOptions, useLanguageStore } from '../../src/state/useLanguageStore';
import { usePreferredCurrency } from '../../src/state/usePreferredCurrency';
import { useThemeColors } from '../../src/theme/theme';

export default function SettingsScreen() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const user = useAuthStore((state) => state.user);
  const { appearance, ready, saving, saveFailed, setAppearance } = useAppearanceStore();
  const cardColors = { backgroundColor: colors.surface, borderColor: colors.border };

  return (
    <Screen padding="none" keyboardShouldPersistTaps="handled">
      <AppHeader authenticated={user !== null} />
      <View style={styles.page}>
        <Text size="xl" weight="bold">{t('navigation.settings')}</Text>
        <View style={[styles.card, cardColors]}>
          <Text size="lg" weight="bold">{t('settings.appearance')}</Text>
          <View accessibilityRole="radiogroup" accessibilityLabel={t('settings.appearance')} style={styles.options}>
            {appearanceOptions.map((option) => (
              <Pressable
                accessibilityRole="radio"
                aria-checked={appearance === option}
                disabled={!ready || saving}
                key={option}
                onPress={() => void setAppearance(option)}
                style={[
                  styles.option,
                  { borderColor: appearance === option ? colors.accent : colors.border },
                  appearance === option && { backgroundColor: colors.accentSoft },
                ]}
              >
                <Text weight="bold" color={appearance === option ? colors.accentText : colors.text}>
                  {t(`settings.theme.${option}`)}
                </Text>
              </Pressable>
            ))}
          </View>
          {saveFailed && <Text color={colors.danger}>{t('settings.appearanceError')}</Text>}
        </View>
        <View style={[styles.card, cardColors]}>
          <LanguageSetting />
        </View>
        {user && (
          <View style={[styles.card, cardColors]}>
            <CurrencySetting key={user.id} userId={user.id} />
          </View>
        )}
        <View style={[styles.card, cardColors]}>
          <Text size="lg" weight="bold">{t('settings.profile')}</Text>
          {user ? (
            <ProfileEditor key={user.id} userId={user.id} email={user.email} />
          ) : (
            <>
              <Text color={colors.mutedText}>{t('settings.profileGuest')}</Text>
              <StyledButton label={t('common.login')} onPress={() => router.navigate('/login')} />
            </>
          )}
        </View>
      </View>
    </Screen>
  );
}

const languageNames = { en: 'English', nl: 'Nederlands' };

function LanguageSetting() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const { preference, ready, saving, saveFailed, setPreference } = useLanguageStore();
  const title = t('settings.language');

  return (
    <>
      <Text size="lg" weight="bold">{title}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={title} style={styles.options}>
        {languageOptions.map((option) => {
          const selected = preference === option;
          return (
            <Pressable
              key={option}
              accessibilityRole="radio"
              aria-checked={selected}
              disabled={!ready || saving}
              onPress={() => void setPreference(option)}
              style={[styles.option, {
                borderColor: selected ? colors.accent : colors.border,
                backgroundColor: selected ? colors.accentSoft : colors.surface,
              }]}
            >
              <Text weight="bold" color={selected ? colors.accentText : colors.text}>
                {option === 'system' ? t('settings.theme.system') : languageNames[option]}
              </Text>
            </Pressable>
          );
        })}
      </View>
      {saveFailed && <Text color={colors.danger}>{t('settings.languageSaveError')}</Text>}
    </>
  );
}

function CurrencySetting({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const { state, setCurrency, retry } = usePreferredCurrency(userId);
  const [options, setOptions] = useState<Awaited<ReturnType<typeof listPurchaseCurrencies>>>();
  const [optionsError, setOptionsError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);

  useEffect(() => {
    let active = true;
    void listPurchaseCurrencies().then(
      (currencies) => { if (active) setOptions(currencies); },
      () => { if (active) setOptionsError(true); },
    );
    return () => { active = false; };
  }, [attempt]);

  async function save(code: string, minorUnit: number) {
    setSaving(true);
    setSaveError(false);
    try {
      await updatePreferredCurrency(userId, code);
      setCurrency({ code, minorUnit });
    } catch {
      setSaveError(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Text size="lg" weight="bold">{t('settings.preferredCurrency')}</Text>
      <Text color={colors.mutedText}>{t('settings.currencyDescription')}</Text>
      {state.status === 'error' || optionsError ? (
        <>
          <Text color={colors.danger}>{t('settings.currencyLoadError')}</Text>
          <StyledButton label={t('settings.retry')} variant="secondary" onPress={() => {
            retry();
            setOptionsError(false);
            setAttempt((previous) => previous + 1);
          }} />
        </>
      ) : state.status !== 'ready' || !options ? <Spinner color={colors.accentText} /> : (
        <View accessibilityRole="radiogroup" accessibilityLabel={t('settings.preferredCurrency')} style={styles.options}>
          {options.map(({ code, minor_unit }) => {
            const selected = code === state.currency.code;
            return (
              <Pressable key={code} accessibilityRole="radio" aria-checked={selected} disabled={saving}
                onPress={() => { if (!selected) void save(code, minor_unit); }}
                style={[styles.option, {
                  borderColor: selected ? colors.accent : colors.border,
                  backgroundColor: selected ? colors.accentSoft : colors.surface,
                }]}>
                <Text weight="bold" color={selected ? colors.accentText : colors.text}>{code}</Text>
              </Pressable>
            );
          })}
        </View>
      )}
      {saveError && <Text color={colors.danger}>{t('settings.currencySaveError')}</Text>}
    </>
  );
}

/** Story_002: The account key isolates this form's draft and request state across sign-ins. */
function ProfileEditor({ userId, email }: { userId: string; email: string }) {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const [displayName, setDisplayName] = useState('');
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<'invalid' | 'saveError' | 'saved' | null>(null);

  useEffect(() => {
    let active = true;
    void getDisplayName(userId).then(
      (name) => {
        if (!active) return;
        setDisplayName(name);
        setLoadState('ready');
      },
      () => {
        if (active) setLoadState('error');
      },
    );
    return () => { active = false; };
  }, [userId, loadAttempt]);

  /** Story_002: Keep the draft in the form until the server confirms the save. */
  const save = async () => {
    if (!isValidDisplayName(displayName)) {
      setFeedback('invalid');
      return;
    }

    setFeedback(null);
    setSaving(true);
    try {
      setDisplayName(await updateDisplayName(userId, displayName));
      setFeedback('saved');
    } catch {
      setFeedback('saveError');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <View>
        <Text size="sm" weight="medium">{t('login.emailLabel')}</Text>
        <Text color={colors.mutedText}>{email}</Text>
      </View>
      {loadState === 'loading' && <Spinner color={colors.accentText} />}
      {loadState === 'error' && (
        <>
          <Text color={colors.danger}>{t('settings.loadError')}</Text>
          <StyledButton
            label={t('settings.retry')}
            onPress={() => {
              setLoadState('loading');
              setLoadAttempt((attempt) => attempt + 1);
            }}
          />
        </>
      )}
      {loadState === 'ready' && (
        <>
          <InputField
            editable={!saving}
            label={t('settings.displayName')}
            value={displayName}
            onChangeText={(name) => {
              setDisplayName(name);
              setFeedback(null);
            }}
            error={feedback === 'invalid' ? t('settings.invalidName') : undefined}
          />
          {feedback === 'saved' && <Text>{t('settings.saved')}</Text>}
          {feedback === 'saveError' && <Text color={colors.danger}>{t('settings.saveError')}</Text>}
          <StyledButton label={t('settings.save')} isLoading={saving} onPress={() => void save()} />
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  page: {
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
    padding: 24,
    gap: 20,
  },
  card: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 16,
    gap: 16,
  },
  options: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  option: {
    flexGrow: 1,
    minHeight: 48,
    paddingHorizontal: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 12,
  },
});
