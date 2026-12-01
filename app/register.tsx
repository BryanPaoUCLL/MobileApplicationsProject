import { Redirect, router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AuthCloseButton } from '../src/components/AuthCloseButton';
import { InputField } from '../src/components/primitives/InputField';
import { Screen } from '../src/components/primitives/Screen';
import { Stack } from '../src/components/primitives/Stack';
import { Text } from '../src/components/primitives/Text';
import { StyledButton } from '../src/components/StyledButton';
import { createVerifiedAccount, sendRegistrationCode } from '../src/services/authService';
import { useAuthStore } from '../src/state/useAuthStore';
import { useThemeColors } from '../src/theme/theme';

type Action = 'send' | 'create';

const errorKeys: Record<string, string> = {
  rate_limited: 'register.errors.rateLimited',
  invalid_email: 'register.invalidEmail',
  invalid_code: 'register.invalidCode',
  weak_password: 'register.errors.weakPassword',
  account_exists: 'register.errors.accountExists',
};

export default function RegisterScreen() {
  const { t } = useTranslation();
  const colors = useThemeColors();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const login = useAuthStore((state) => state.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [action, setAction] = useState<Action | null>(null);
  const [codeSent, setCodeSent] = useState(false);
  const [error, setError] = useState('');
  const busy = action !== null;

  if (isAuthenticated && !busy) return <Redirect href="/overview" />;

  const submit = async (nextAction: Action) => {
    if (busy) return;
    setError('');
    const address = email.trim().toLowerCase();
    const token = code.trim();

    if (!/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(address)) {
      setError(t('register.invalidEmail'));
      return;
    }
    if (nextAction === 'create' && password.length < 6) {
      setError(t('register.invalidPassword'));
      return;
    }
    if (nextAction === 'create' && !/^\d{6}$/.test(token)) {
      setError(t('register.invalidCode'));
      return;
    }

    setAction(nextAction);
    try {
      if (nextAction === 'send') {
        await sendRegistrationCode(address);
        setEmail(address);
        setCode('');
        setCodeSent(true);
      } else {
        await createVerifiedAccount(address, password, token);
        setPassword('');
        try {
          await login(address, password);
          router.replace('/overview');
        } catch {
          router.replace('/login');
        }
      }
    } catch (requestError) {
      const code = requestError instanceof Error ? requestError.message : '';
      setError(t(errorKeys[code] ?? `register.errors.${nextAction}`));
    } finally {
      setAction(null);
    }
  };

  return (
    <Screen padding="none" keyboardShouldPersistTaps="handled">
      <AuthCloseButton
        label={t('register.close')}
        onPress={() => router.replace('/')}
        disabled={busy}
      />
      <View style={styles.form}>
        <Stack padding="lg" gap="md">
          <Text size="xl" weight="bold" align="center">
            {t('register.title')}
          </Text>
          <InputField
            label={t('login.emailLabel')}
            value={email}
            onChangeText={(address) => {
              setEmail(address);
              setCode('');
              setCodeSent(false);
              setError('');
            }}
            placeholder={t('login.emailPlaceholder')}
            inputMode="email"
            autoComplete="email"
            editable={!busy}
          />
          <InputField
            label={t('login.passwordLabel')}
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="new-password"
            editable={!busy}
          />
          <InputField
            label={t('register.codeLabel')}
            value={code}
            onChangeText={setCode}
            inputMode="numeric"
            autoComplete="one-time-code"
            editable={!busy}
          />
          <StyledButton
            label={t(codeSent ? 'register.resend' : 'register.send')}
            variant="secondary"
            onPress={() => void submit('send')}
            isLoading={action === 'send'}
          />
          {codeSent && <Text color={colors.mutedText}>{t('register.checkInbox')}</Text>}
          {error ? <Text color={colors.danger}>{error}</Text> : null}
          <StyledButton
            label={t('register.title')}
            onPress={() => void submit('create')}
            isLoading={action === 'create'}
            testID="registration-submit"
          />
          <Pressable
            accessibilityRole="link"
            disabled={busy}
            onPress={() => router.replace('/login')}
            style={styles.action}
          >
            <Text color={colors.mutedText}>{t('register.backToLogin')}</Text>
          </Pressable>
        </Stack>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  form: { width: '100%', maxWidth: 480, alignSelf: 'center' },
  action: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
