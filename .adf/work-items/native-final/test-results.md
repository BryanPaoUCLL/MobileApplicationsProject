# Native final test results

| Check | Result | Evidence |
| --- | --- | --- |
| TypeScript | Pass | `npx tsc --noEmit` exited successfully after Expo regenerated the route types. |
| Web production export | Pass | `npx expo export --platform web` generated `dist/settings.html`. The local preview returned HTTP 200 for `/settings` and `/login`. |
| Story_001, web | Pass | Cypress opened Settings from the mobile guest menu, confirmed the guest prompt, selected Dark, reloaded to verify persistence, and navigated to Games. |
| Story_002, web with mocked Supabase | Pass | Cypress signed in with a mocked session, loaded the profile, rejected an empty name, handled a failed save without losing the draft, retried successfully, and reloaded to verify the saved value. |
| Native appearance configuration | Pass | Expo config introspection showed automatic appearance for both Android and iOS. |
| Android export | Partial | Metro exported the Android JavaScript bundle with `--no-bytecode`. The default export hit a Windows permission error when running the Hermes compiler. An installable native build was not verified. |
| Native device and live profile | Pending | No device was connected. The browser test used mocked Supabase responses, so it did not verify the lecturer account, the live profile row, or backend account isolation. |

## Reproduce the web checks

1. Configure the Expo public Supabase variables using the README, then run `npx expo export --platform web`.
2. Run `npx vite preview --port 8190 --strictPort`.
3. Run `npx cypress run --spec cypress/e2e/settings.cy.ts --config baseUrl=http://localhost:8190`. The production preview run finished with 2 passing and 0 failing.

## Native acceptance checks still to run

- **Story_001:** On the installed build, follow the README's system appearance steps and confirm that the explicit override survives a full restart.
- **Story_002:** Sign in with the README test account, save a temporary display name, sign out and back in, confirm the saved name, and restore the original value. Cover an 81-character name, a network failure during a save, and switching to a second test account. Record the platform and build used.
