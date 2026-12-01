# Native final analysis

This work item covers two behaviors required by the final assignment: changing app preferences in a Settings screen and editing the signed-in user's profile. The source is rubric item 6. Item 5 also applies to the screen's design. The appearance setting gives the lecturer a way to exercise the device integration listed in item 4.

| Requirement | Behavior | Story |
| --- | --- | --- |
| NF-01 | Reach Settings from the app menu and change a preference that survives a restart. | Story_001 |
| NF-02 | Read and update your own profile from Settings. The saved change survives sign-out and sign-in. | Story_002 |

## Proposed scope

- Start with one app preference, appearance. Offer System, Light, and Dark. System is the default and follows the device. Store the preference on the device.
- Start with one editable profile field, display name. Show the sign-in email as read-only. Guests can change appearance and see a sign-in prompt in the profile section.
- Reuse existing English and Dutch translations, navigation, and design components. Registration, credential changes, and profile photos are outside this work item.

## Failure cases

- A missing or unreadable local preference falls back to System.
- The profile editor validates the display name and reports a failed save without discarding the draft or replacing the last saved value.
- Only the owner can read or update their profile. Switching accounts clears the previous profile from the screen.

See the [project context](../../project-context.md) for the existing app and [architecture](../../architecture/architecture.md) for implementation decisions.
