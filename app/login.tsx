import { useState } from "react";
import { StyleSheet, View } from "react-native";
import { Link, Redirect, router } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuthStore } from "../src/state/useAuthStore";
import { AuthCloseButton } from "../src/components/AuthCloseButton";
import { InputField } from "../src/components/primitives/InputField";
import { StyledButton } from "../src/components/StyledButton";
import { Stack } from "../src/components/primitives/Stack";
import { Text } from "../src/components/primitives/Text";
import { useThemeColors } from "../src/theme/theme";
import { useTranslation } from "react-i18next";

export default function LoginScreen() {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState("");
	const { login, isAuthenticated, isInitialized, isLoading } = useAuthStore();
	const colors = useThemeColors();
	const { t } = useTranslation();

	if (isInitialized && isAuthenticated) {
		return <Redirect href="/overview" />;
	}

	const handleLogin = async () => {
		setError("");
		try {
			await login(email, password);
			router.replace("/overview");
		} catch (loginError) {
			setError(loginError instanceof Error ? loginError.message : t("login.errorFallback"));
		}
	};

	return (
		<SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
			<AuthCloseButton label={t("login.close")} onPress={() => router.replace("/")} />
			<View style={styles.formContainer}>
				<Stack gap="lg" padding="lg">
					<Text size="xl" weight="bold" align="center">
						{t("login.title")}
					</Text>
					<InputField
						label={t("login.emailLabel")}
						value={email}
						onChangeText={setEmail}
						placeholder={t("login.emailPlaceholder")}
						testID="email-input"
					/>
					<InputField
						label={t("login.passwordLabel")}
						value={password}
						onChangeText={setPassword}
						secureTextEntry
						testID="password-input"
						error={error !== "" ? error : undefined}
					/>
					<StyledButton
						label={t("common.login")}
						onPress={handleLogin}
						isLoading={isLoading}
						testID="login-button"
					/>
					<Text align="center" color={colors.mutedText}>
						{t("register.prompt")}{" "}
						<Link href="/register">
							<Text weight="bold" color={colors.accentText}>{t("register.title")}</Text>
						</Link>
					</Text>
				</Stack>
			</View>
		</SafeAreaView>
	);
}

const styles = StyleSheet.create({
	container: { flex: 1 },
	formContainer: {
		width: "100%",
		maxWidth: 480,
		alignSelf: "center",
	},
});
