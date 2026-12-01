# Native final stories

Epic: Settings and profile. Delivery context: final native assignment.

## Story_001 · Add a Settings screen

As an app user, I want to change the app's appearance from Settings so I can use a theme that suits me.

- **Traceability:** NF-01 and rubric items 4–6.
- **Layers:** Front-End, Persistency.
- **Dependencies:** None.
- **Deliverables:** A Settings screen linked from the app menu and a persistent appearance preference.

### Acceptance criteria

1. A guest or signed-in user can open Settings from the app menu. The screen uses the existing app design and translated labels.
2. The user can choose System, Light, or Dark. Choosing Light or Dark updates the current screen and shared app UI immediately.
3. Relaunching the app restores the selection. If no valid preference exists, the selected option is System.
4. With System selected, the app follows the device's light or dark appearance. With an explicit theme selected, the app keeps that theme when the device appearance changes.

### Test scenarios

- Open Settings as a guest and as a signed-in user. Select Dark, check another screen, and relaunch the app.
- Switch to System, then toggle the phone's appearance and return to the app. Repeat with Light selected to verify the override.
- Regression check: navigate to Home, Games, Overview, and Statistics after a theme change.

## Story_002 · Let users edit their profile

As a signed-in user, I want to edit my display name from Settings so my account reflects the name I choose.

- **Traceability:** NF-02 and rubric items 5–6.
- **Layers:** Front-End, Integration, Persistency, Security.
- **Dependencies:** Story_001 and the existing Supabase authentication and profile schema.
- **Deliverables:** A profile section in Settings with a display-name editor and read-only sign-in email.

### Acceptance criteria

1. A signed-in user sees their saved display name and sign-in email. A guest sees a sign-in prompt and cannot save profile changes.
2. The app trims leading and trailing whitespace and only saves a display name between 1 and 80 characters. Invalid input shows a validation message.
3. Saving updates the current user's profile and confirms success. The saved display name appears when reopening Settings and after signing out and back in.
4. If saving fails, the app shows an error and preserves the user's input for retry. The previously saved name remains in effect.
5. Account changes clear the previous user's profile from the screen. The backend permits profile reads and updates only for the owner.

### Test scenarios

- Sign in, change the display name, reopen Settings, then sign out and back in. Verify the saved name and restore the original value after the test.
- Try a whitespace-only name, an 81-character name, and a valid name with surrounding spaces. Disable the network during a save and verify that the draft remains available to retry.
- Regression check: verify sign-in and sign-out still work, guests cannot edit a profile, and a second test account sees only its own profile.
