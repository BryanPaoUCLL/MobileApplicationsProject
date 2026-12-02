import { router } from "expo-router";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useTranslation } from "react-i18next";
import { Screen } from "../../src/components/primitives/Screen";
import { Text } from "../../src/components/primitives/Text";
import { AppHeader } from "../../src/components/AppHeader";
import { RemovePurchaseButton } from "../../src/components/RemovePurchaseButton";
import { SpendingTabBar } from "../../src/components/SpendingTabBar";
import { StyledButton } from "../../src/components/StyledButton";
import { Spinner } from "../../src/components/primitives/Spinner";
import { convertPurchase } from "../../src/services/exchangeRateService";
import { useAuthStore } from "../../src/state/useAuthStore";
import { useExchangeRates } from "../../src/state/useExchangeRates";
import { usePreferredCurrency } from "../../src/state/usePreferredCurrency";
import { usePurchases } from "../../src/state/usePurchases";
import { useThemeColors } from "../../src/theme/theme";
import { formatCurrency } from "../../src/utils/formatCurrency";

export default function OverviewScreen() {
	const userId = useAuthStore((state) => state.user?.id);
	return <OverviewContent key={userId ?? "guest"} userId={userId} />;
}

function OverviewContent({ userId }: { userId?: string }) {
	const colors = useThemeColors();
	const { t, i18n } = useTranslation();
	const language = i18n.resolvedLanguage ?? "en";
	const isAuthenticated = Boolean(userId);
	const { state, refresh, removal, remove } = usePurchases(userId);
	const summaryPurchases = state.status === "ready" ? state.purchases : [];
	const recentPurchases = state.status === "ready" ? state.recentPurchases : [];
	const preference = usePreferredCurrency(userId);
	const preferred = preference.state.status === "ready" ? preference.state.currency : undefined;
	const summaryNeedsRates = Boolean(preferred && summaryPurchases.some(({ currency }) => currency !== preferred.code));
	const needsRates = summaryNeedsRates || Boolean(preferred && recentPurchases.some(({ currency }) => currency !== preferred.code));
	const exchange = useExchangeRates(needsRates);
	const rates = exchange.state.status === "ready" ? exchange.state.rates : undefined;
	const convertedAmounts = summaryPurchases.map((purchase) => preferred ? convertPurchase(purchase, preferred, rates) : null);
	const convertedTotal = convertedAmounts.reduce<number>((sum, amount) => sum + (amount ?? 0), 0);
	const hasTotal = Boolean(preferred && summaryPurchases.length > 0 && Number.isSafeInteger(convertedTotal) &&
		convertedAmounts.every((amount) => amount !== null));
	const converting = summaryPurchases.length > 0 &&
		(preference.state.status === "loading" || (summaryNeedsRates && exchange.state.status === "loading"));
	const conversionUnavailable = summaryPurchases.length > 0 && !hasTotal && !converting;
	const totals = new Map<string, { amountMinor: number; minorUnit: number }>();
	const purchasesByGame = new Map<string, number>();
	for (const { gameName, amountMinor, currency, minorUnit } of summaryPurchases) {
		totals.set(currency, { amountMinor: (totals.get(currency)?.amountMinor ?? 0) + amountMinor, minorUnit });
		if (gameName) purchasesByGame.set(gameName, (purchasesByGame.get(gameName) ?? 0) + 1);
	}
	const topGame = [...purchasesByGame].sort((first, second) => second[1] - first[1])[0]?.[0];
	const openGame = (name: string) => router.push({ pathname: "/game", params: { name } });

	return (
		<Screen padding="none" scrollable={false}>
			<AppHeader authenticated={isAuthenticated} />
			<ScrollView contentContainerStyle={styles.scrollContent}>
				<View style={styles.page}>
				<View style={styles.intro}>
					<Text size="xl" weight="bold">
						{t("overview.title")}
					</Text>
					<Text color={colors.mutedText}>{t("overview.subtitle")}</Text>
				</View>

				<View style={[styles.summaryCard, { backgroundColor: colors.accentSoft, borderColor: colors.accent }]}>
					<Text color={colors.accentText} weight="bold">
						{t("overview.lastThirtyDays")}
					</Text>
					{!summaryPurchases.length && <Text size="xl" weight="bold">—</Text>}
					{converting && <Spinner color={colors.accentText} />}
					{hasTotal && preferred && (
						<>
							<Text size="xl" weight="bold">
								{formatCurrency(convertedTotal, preferred.code, language, preferred.minorUnit)}
							</Text>
							{summaryNeedsRates && <Text size="sm" color={colors.mutedText}>{t("overview.estimatedTotal")}</Text>}
						</>
					)}
					{conversionUnavailable && [...totals].map(([currency, { amountMinor, minorUnit }]) => (
						<Text key={currency} size="xl" weight="bold">
							{formatCurrency(amountMinor, currency, language, minorUnit)}
						</Text>
					))}
					{conversionUnavailable && (
						<>
							<Text size="sm" color={colors.mutedText}>{t("overview.conversionUnavailable")}</Text>
							<StyledButton variant="secondary" label={t("games.retry")} onPress={() => {
								if (preference.state.status === "error") preference.retry();
								else exchange.retry();
							}} />
						</>
					)}
					<View style={styles.summaryStats}>
						<View style={styles.stat}>
							<Text color={colors.mutedText} size="sm">
								{t("overview.purchases")}
							</Text>
							<Text size="lg" weight="bold">
								{state.status === "ready" ? summaryPurchases.length : "—"}
							</Text>
						</View>
						<View style={styles.stat}>
							<Text color={colors.mutedText} size="sm">
								{t("overview.topGame")}
							</Text>
							{topGame ? (
								<Pressable accessibilityRole="button" hitSlop={8} onPress={() => openGame(topGame)}>
									<Text size="lg" weight="bold" color={colors.accentText}>{topGame} ›</Text>
								</Pressable>
							) : <Text size="lg" weight="bold">—</Text>}
						</View>
					</View>
				</View>

				<View style={styles.section}>
					<Text size="lg" weight="bold">
						{t("overview.recentPurchases")}
					</Text>
					{removal.status === "error" && (
						<View accessibilityRole="alert"><Text color={colors.danger}>{t("purchase.removeError")}</Text></View>
					)}

					<View style={styles.purchaseList}>
						{recentPurchases.map((purchase) => {
							const { gameName } = purchase;
							const converted = preferred ? convertPurchase(purchase, preferred, rates) : null;
							return (
							<View key={purchase.id} style={[styles.purchaseCard, {
								backgroundColor: colors.surface, borderColor: colors.border,
							}]}>
							<Pressable
								accessibilityRole={gameName ? "button" : undefined}
								accessibilityHint={gameName ? t("gameDetails.open", { name: gameName }) : undefined}
								onPress={gameName ? () => openGame(gameName) : undefined}
								style={({ pressed }) => [
									styles.purchaseContent,
									pressed && styles.pressed,
								]}
							>
								<View style={[styles.gameInitial, { backgroundColor: colors.accentSoft }]}>
									<Text color={colors.accentText} weight="bold">
										{gameName?.charAt(0) ?? "—"}
									</Text>
								</View>

								<View style={styles.purchaseInfo}>
									<Text weight="bold">
										{purchase.quantity > 1
											? t("purchase.withQuantity", { quantity: purchase.quantity, item: purchase.productName })
											: purchase.productName}
									</Text>
									<Text color={colors.mutedText} size="sm">
										{[gameName, t(`categories.${purchase.category}`, { defaultValue: purchase.category })].filter(Boolean).join(" · ")}
									</Text>
									<Text color={colors.mutedText} size="sm">
										{new Date(purchase.purchasedAt).toLocaleDateString(language)}
									</Text>
								</View>

								<View style={styles.purchasePrice}>
									<Text weight="bold" align="right">
										{formatCurrency(purchase.amountMinor, purchase.currency, language, purchase.minorUnit)}
										{preferred && purchase.currency !== preferred.code && converted !== null
											? ` (${formatCurrency(converted, preferred.code, language, preferred.minorUnit)})`
											: null}
									</Text>
								</View>
							</Pressable>
							<RemovePurchaseButton
								item={purchase.productName}
								armed={removal.status === "armed" && removal.id === purchase.id}
								removing={removal.status === "removing" && removal.id === purchase.id}
								disabled={removal.status === "removing"}
								onPress={() => void remove(purchase.id)}
							/>
							</View>
							);
						})}

						{isAuthenticated && state.status === "loading" && <Spinner color={colors.accentText} />}
						{isAuthenticated && state.status === "error" && (
							<>
								<Text color={colors.danger}>{t("purchase.loadError")}</Text>
								<StyledButton variant="secondary" label={t("games.retry")} onPress={refresh} />
							</>
						)}
						{isAuthenticated && state.status === "ready" && recentPurchases.length === 0 && (
							<>
								<Text color={colors.mutedText}>{t("overview.noPurchases")}</Text>
								<StyledButton variant="secondary" label={t("navigation.games")} onPress={() => router.push("/games")} />
							</>
						)}

						{!isAuthenticated && (
							<View
								style={[
									styles.loginPrompt,
									{ backgroundColor: colors.surface, borderColor: colors.border },
								]}
							>
								<View style={[styles.loginPromptIcon, { backgroundColor: colors.accentSoft }]}>
									<Text color={colors.accentText} size="xl" weight="bold">
										LG
									</Text>
								</View>
								<Text size="lg" weight="bold" align="center">
									{t("overview.loginPromptTitle")}
								</Text>
								<Text color={colors.mutedText} align="center">
									{t("overview.loginPromptDescription")}
								</Text>
								<Pressable
									accessibilityRole="button"
									onPress={() => router.push("/login")}
									style={({ pressed }) => [
										styles.loginButton,
										{ backgroundColor: pressed ? colors.accentPressed : colors.accent },
										pressed && styles.pressed,
									]}
								>
									<Text color={colors.buttonText} weight="bold">
										{t("landing.loginCta")}
									</Text>
								</Pressable>
							</View>
						)}
					</View>
				</View>
				</View>
			</ScrollView>
			<SpendingTabBar activeTab="overview" />
		</Screen>
	);
}

const styles = StyleSheet.create({
	scrollContent: {
		flexGrow: 1,
	},
	page: {
		width: "100%",
		maxWidth: 960,
		alignSelf: "center",
		gap: 24,
		paddingHorizontal: 24,
		paddingTop: 32,
		paddingBottom: 32,
	},
	intro: {
		gap: 6,
	},
	summaryCard: {
		gap: 12,
		padding: 22,
		borderWidth: 1,
		borderRadius: 20,
	},
	summaryStats: {
		flexDirection: "row",
		flexWrap: "wrap",
		gap: 24,
		paddingTop: 6,
	},
	stat: {
		minWidth: 120,
		gap: 2,
	},
	section: {
		gap: 12,
	},
	purchaseList: {
		gap: 10,
	},
	purchaseCard: {
		minHeight: 78,
		flexDirection: "row",
		alignItems: "center",
		gap: 4,
		paddingRight: 6,
		borderWidth: 1,
		borderRadius: 16,
	},
	purchaseContent: {
		flex: 1,
		minWidth: 0,
		alignSelf: "stretch",
		paddingVertical: 14,
		paddingLeft: 14,
		flexDirection: "row",
		alignItems: "center",
		gap: 10,
	},
	gameInitial: {
		width: 44,
		height: 44,
		alignItems: "center",
		justifyContent: "center",
		borderRadius: 14,
	},
	purchaseInfo: {
		flex: 1,
		gap: 2,
	},
	purchasePrice: {
		maxWidth: "45%",
	},
	pressed: {
		opacity: 0.72,
	},
	loginPrompt: {
		minHeight: 260,
		padding: 28,
		alignItems: "center",
		justifyContent: "center",
		gap: 12,
		borderWidth: 1,
		borderRadius: 18,
	},
	loginPromptIcon: {
		width: 58,
		height: 58,
		alignItems: "center",
		justifyContent: "center",
		marginBottom: 4,
		borderRadius: 18,
	},
	loginButton: {
		minHeight: 48,
		paddingHorizontal: 22,
		alignItems: "center",
		justifyContent: "center",
		marginTop: 6,
		borderRadius: 14,
	},
});
