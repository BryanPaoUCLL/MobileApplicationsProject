# Lavish Gamers project context

## Business context

Lavish Gamers is an individual UCLL Mobile Applications course project for players who buy games, microtransactions, or subscriptions. It aims to help players understand their gaming expenses and compare regional prices in a common currency. See [README.md](../README.md) for the audience, roadmap, local setup, and lecturer test account.

## Functional context

The current app has a public homepage, a searchable game catalogue with genre filters, and Overview and Statistics screens. The catalogue reads from Supabase. Overview and Statistics use sample purchase data. Supabase supports email and password login. The app reads the device locale for English or Dutch and follows the system colour scheme. The midterm web version is deployed as a PWA.

The final assignment calls for a working native app with consistent UI and UX, a working lecturer login documented in the README, at least one native feature with README test instructions, and a Settings screen where users can change preferences and edit their profile. The existing system appearance integration is a candidate for the native feature and needs verification on a native build. Settings and profile editing are pending. The rubric does not specify a native upload format or distribution method.

## Technical context

- The project follows the existing Expo, React Native, Expo Router, and TypeScript boilerplate. Android and iOS are the target mobile platforms.
- Routes live under `app/`. Shared components, Zustand state, services, theme, and translations live under `src/`.
- Supabase provides authentication, the hosted database, and storage for catalogue images. Schema changes are tracked under `supabase/migrations/`. See the README for client environment configuration.
- `eas.json` contains native build profiles. TypeScript can be checked with `npx tsc --noEmit`, and the repository has a Cypress login test for the web app. Verify native acceptance criteria on a device or emulator and record the platform and build used.
