# Lavish Gamers

Lavish Gamers is a tracker for games, microtransactions, subscriptions, and other gaming expenses. It can also help users compare regional prices by converting them into one currency.

For example, users can compare an item costing EUR 5 in Europe with the same item costing JPY 600(~€3.5) in Japan.

## Live app

https://mobile-applications-project.vercel.app/

## Test account

Use this test account to log in without registering:

```text
Email: testuser@example.com
Password: testing
```

## Target audience

- Players who purchase games or in-game content.
- Players with subscriptions or battle passes.
- Budget-conscious players who want to understand their spending.
- Players who compare prices between regional stores.

## Current version

- Public homepage, spending overview, and game catalogue.
- Search and genre filters.
- Game images from Supabase Storage.
- Supabase authentication and hosted database.
- English and Dutch translations.
- Light and dark themes.
- Installable PWA.

## Roadmap

- [x] Build the homepage, Overview, Games, and Login screens.
- [x] Add the shared game catalogue, search, genres, and images.
- [x] Add Supabase authentication and database security.
- [x] Add translations, themes, and PWA support.
- [ ] Create, edit, and delete purchases.
- [ ] Compare regional prices and currencies.
- [ ] Add real spending statistics and charts.
- [ ] Complete detail screens and mobile releases.

## Competitors

- Steam purchase history: limited to Steam purchases.
- PlayStation and Xbox histories: limited to their own platforms.
- Spendee and Wallet: general expense trackers without gaming-specific statistics, regional price comparisons.

Lavish Gamers focuses on gaming expenses across games, platforms, stores, regions, and currencies.

## Setup

Requirements: Node.js 20 or newer, npm, and Git.

```bash
git clone https://github.com/BryanPaoUCLL/MobileApplicationsProject.git
cd MobileApplicationsProject
npm install
```

Copy the example environment file:

```bash
cp .env.example .env.local
```

On Windows PowerShell, use `Copy-Item .env.example .env.local` instead. Then replace the publishable-key placeholder in `.env.local`:

```env
EXPO_PUBLIC_SUPABASE_URL=https://ifxqlzkptuhewqqfqqng.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
```

Start development mode:

```bash
npx expo start --web --clear
```

Build and test the PWA:

```bash
npx expo export --platform web
npx expo serve
```

## Database

The hosted Supabase database is available at `https://ifxqlzkptuhewqqfqqng.supabase.co`. Database changes are stored in `supabase/migrations`.

### Registration

Request a six-digit code on the registration form. Enter it alongside your email and password, then select **Create an account**. The account is created only after the code is accepted. Codes expire after 10 minutes.

Apply the `pre_signup_email_verification` migration and deploy the `register-account` Edge Function. Under **Edge Functions → Secrets**, set `REGISTRATION_SMTP_HOST`, `REGISTRATION_SMTP_USERNAME`, `REGISTRATION_SMTP_PASSWORD`, and `REGISTRATION_SMTP_FROM`. Use SMTP over TLS on port 465. For Gmail, use `smtp.gmail.com`, the Gmail address for both username and From address, and a Google App Password. The function uses these secrets to send its own email.

Test with a fresh address. Request a code and confirm the account is absent in **Authentication → Users**. Enter the code, confirm the account appears, and test password login. Once this works, turn off **Allow new users to sign up** in Supabase Auth to close the old direct signup path. Existing users can still sign in. Previously created, unconfirmed accounts need to finish their original confirmation or be handled by the project administrator.

## Native features

### Follow device appearance

1. Open the installed Android or iOS app and go to **Menu → Settings → Appearance**.
2. Select **System**, switch between light and dark mode in the phone's settings, and return to the app. Settings and the other screens should follow the phone's appearance.
3. Select **Light** or **Dark** in the app, change the phone's appearance again, and relaunch the app. It should keep the selected override.

## Author

Bryan Pao — Mobile Applications, UCLL
