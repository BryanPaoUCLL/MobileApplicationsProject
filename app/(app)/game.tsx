import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppHeader } from '../../src/components/AppHeader';
import { GameMicrotransactions } from '../../src/components/GameMicrotransactions';
import { Screen } from '../../src/components/primitives/Screen';
import { Spinner } from '../../src/components/primitives/Spinner';
import { Text } from '../../src/components/primitives/Text';
import { getGameByName, type GameCatalogItem } from '../../src/services/gameService';
import { useAuthStore } from '../../src/state/useAuthStore';
import { useThemeColors } from '../../src/theme/theme';

type CatalogueState =
  | { status: 'loading' | 'error' }
  | { status: 'ready'; game: GameCatalogItem | null };

export default function GameDetailsScreen() {
  const { name, from } = useLocalSearchParams<{ name?: string; from?: string }>();
  const gameName = typeof name === 'string' ? name.trim() : '';
  const fromGames = from === 'games';
  const fromHistory = from === 'history';
  const userId = useAuthStore((state) => state.user?.id);
  const colors = useThemeColors();
  const { t } = useTranslation();

  return (
    <Screen padding="none">
      <AppHeader authenticated={Boolean(userId)} />
      <View style={styles.page} testID="game-details">
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace(fromGames ? '/games' : fromHistory ? '/history' : '/overview');
          }}
          style={({ pressed }) => [styles.back, pressed && styles.pressed]}
        >
          <Ionicons name="arrow-back" size={18} color={colors.accentText} />
          <Text weight="bold" color={colors.accentText}>
            {t(fromGames ? 'gameDetails.backToGames' : fromHistory ? 'gameDetails.backToHistory' : 'gameDetails.back')}
          </Text>
        </Pressable>
        {gameName && gameName.length <= 160 ? (
          <GameContent key={gameName} name={gameName} userId={userId} />
        ) : (
          <Text size="xl" weight="bold">{t('gameDetails.notFound')}</Text>
        )}
      </View>
    </Screen>
  );
}

function GameContent({ name, userId }: { name: string; userId?: string }) {
  const colors = useThemeColors();
  const { t } = useTranslation();
  const [catalogue, setCatalogue] = useState<CatalogueState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const [coverFailed, setCoverFailed] = useState(false);
  const game = catalogue.status === 'ready' ? catalogue.game : null;

  useEffect(() => {
    let active = true;
    void getGameByName(name).then(
      (entry) => { if (active) setCatalogue({ status: 'ready', game: entry }); },
      () => { if (active) setCatalogue({ status: 'error' }); },
    );
    return () => { active = false; };
  }, [name, attempt]);

  if (catalogue.status === 'ready' && !game) {
    return <Text size="xl" weight="bold">{t('gameDetails.notFound')}</Text>;
  }

  const cardColors = { backgroundColor: colors.surface, borderColor: colors.border };

  return (
    <>
      <View style={[styles.card, cardColors]}>
        {game?.coverImageUrl && !coverFailed ? (
          <Image
            accessibilityLabel={game.name}
            accessibilityRole="image"
            resizeMode="contain"
            source={{ uri: game.coverImageUrl }}
            onError={() => setCoverFailed(true)}
            style={styles.cover}
          />
        ) : null}
        <Text size="xl" weight="bold">{game?.name ?? name}</Text>
        {catalogue.status === 'loading' && <Spinner color={colors.accentText} />}
        {catalogue.status === 'error' && (
          <>
            <Text color={colors.mutedText}>{t('games.loadErrorTitle')}</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                setCatalogue({ status: 'loading' });
                setAttempt((previous) => previous + 1);
              }}
            >
              <Text weight="bold" color={colors.accentText}>{t('games.retry')}</Text>
            </Pressable>
          </>
        )}
        {game && (
          <>
            <Text color={colors.mutedText}>
              {t('gameDetails.publisher', { name: game.publisher ?? t('games.unknownPublisher') })}
            </Text>
            {game.genres.length > 0 && (
              <View style={styles.genres}>
                {game.genres.map((genre) => (
                  <View key={genre} style={[styles.genre, { backgroundColor: colors.accentSoft }]}>
                    <Text size="sm" weight="bold" color={colors.accentText}>{genre}</Text>
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </View>
      {game && (
        <GameMicrotransactions key={userId ?? 'guest'} userId={userId} gameId={game.id} gameName={game.name} />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  page: { width: '100%', maxWidth: 960, alignSelf: 'center', padding: 24, gap: 20 },
  back: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', minHeight: 44, gap: 8 },
  pressed: { opacity: 0.72 },
  card: { padding: 16, borderRadius: 16, borderWidth: 1, gap: 8 },
  cover: { width: '100%', height: 200, borderRadius: 12, marginBottom: 8 },
  genres: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  genre: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12 },
});
