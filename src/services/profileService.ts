import { getSupabaseClient } from '../lib/supabase';

/** Story_002: Match the database's 1–80 character rule for a trimmed display name. */
export function isValidDisplayName(displayName: string) {
  const length = Array.from(displayName.trim()).length;
  return length >= 1 && length <= 80;
}

/** Story_002: Read the current account's display name using its authenticated session. */
export async function getDisplayName(userId: string): Promise<string> {
  const { data, error } = await getSupabaseClient()
    .from('profiles')
    .select('display_name')
    .eq('id', userId)
    .single();

  if (error) throw error;
  return data.display_name;
}

/** Story_002: Return the saved value only when Supabase confirms an owned row was updated. */
export async function updateDisplayName(userId: string, displayName: string): Promise<string> {
  const { data, error } = await getSupabaseClient()
    .from('profiles')
    .update({ display_name: displayName.trim() })
    .eq('id', userId)
    .select('display_name')
    .single();

  if (error) throw error;
  return data.display_name;
}
