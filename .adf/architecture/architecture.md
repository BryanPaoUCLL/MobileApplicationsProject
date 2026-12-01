# Lavish Gamers architecture

## Native settings and profile

Add a Settings route in Expo Router and expose it in the existing app navigation. Use the existing screen, text, input, and button components and add English and Dutch translation strings.

### Appearance

Persist the device-local preference with the existing AsyncStorage dependency. Resolve the effective scheme in one shared hook using the saved preference and React Native's system colour scheme. Theme consumers, including shared components, should use the effective scheme so that screens and controls agree. Follow system updates while System is active. Use System when stored data is missing or invalid.

### Profile

Use the existing Supabase `public.profiles` table as the source of truth for the display name. The tracked schema keys the row to the authenticated user ID, validates a trimmed length of 1–80 characters, and restricts reads and writes to the owner with row-level security. Use the signed-in client and keep the sign-in email in Supabase Auth. Load the profile on entry and refresh displayed account data after a successful save. Any view that displays the editable name should use the same profile source rather than relying on the auth session's `full_name` metadata. Clear profile data when the session changes.

Verify the existing profile row for the lecturer account before the native test. The tracked migration includes provisioning for existing and new users.

See the [work-item analysis](../work-items/native-final/analysis.md) and [stories](../work-items/native-final/stories.md).
