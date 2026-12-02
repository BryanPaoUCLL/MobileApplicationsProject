import { getSupabaseClient } from '../lib/supabase';

const GAME_IMAGES_BUCKET = 'game-images';

export interface GameCatalogItem {
  id: string;
  name: string;
  publisher: string | null;
  genres: string[];
  coverImageUrl: string | null;
}

function selectGameCatalog() {
  return getSupabaseClient()
    .from('games')
    .select(`
      id,
      name,
      cover_image_path,
      game_companies (
        is_primary,
        role,
        companies (name)
      ),
      game_genres (
        genres (name)
      )
    `);
}

export async function getGameCatalog(): Promise<GameCatalogItem[]> {
  const { data, error } = await selectGameCatalog().order('name');

  if (error !== null) throw error;
  return data.map(toCatalogItem);
}

export async function getGameByName(name: string): Promise<GameCatalogItem | null> {
  const { data, error } = await selectGameCatalog().eq('name', name).maybeSingle();

  if (error !== null) throw error;
  return data === null ? null : toCatalogItem(data);
}

type CatalogRow = NonNullable<Awaited<ReturnType<typeof selectGameCatalog>>['data']>[number];

function toCatalogItem(game: CatalogRow): GameCatalogItem {
  const supabase = getSupabaseClient();
  const publishers = game.game_companies.filter((relationship) => relationship.role === 'publisher');
  const publisher =
    publishers.find((relationship) => relationship.is_primary)?.companies?.name ??
    publishers[0]?.companies?.name ??
    null;
  const genres = game.game_genres
    .map((relationship) => relationship.genres?.name)
    .filter((name): name is string => name !== undefined)
    .sort((first, second) => first.localeCompare(second));
  const coverImagePath = game.cover_image_path ?? (game.name === 'Roblox' ? 'roblox.webp' : null);
  const coverImageUrl = coverImagePath === null
    ? null
    : supabase.storage.from(GAME_IMAGES_BUCKET).getPublicUrl(coverImagePath).data.publicUrl;

  return { id: game.id, name: game.name, publisher, genres, coverImageUrl };
}
