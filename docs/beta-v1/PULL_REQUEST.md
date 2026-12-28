# moonii beta v1: changes for the January 2027 beta

**Branch:** `feat/beta-v1-changes` → `main`. **Do not merge or deploy until Mandeep approves.**

Everything from the "moonii beta version 1 — changes and discussion" list, built in the agreed order. The existing design and brand are kept. Profile and the original pillar icons are unchanged.

## What was built

1. **Home check-in.** On the last day of a phase (or the next open), a card asks which of 3 tips helped, one per pillar, with the original pillar icons. Helped and Save, or "None this time". Once answered it stays away until the next phase ends.
2. **Cycle report.** One magazine-style report per finished cycle: cover with the three circles and dates, "Your cycle ran for" with phase blocks, "How you felt", "What your body was saying", "What worked for you". It arrives when the next period starts. Replaces the monthly report.
3. **My reports.** Report covers in the Cycle tab, newest first.
4. **Community.** "Articles coming soon".
5. **Log.** Calendar (Monday start, phase colours with a key, mood icon on logged days, future days dashed, today outlined). Day card with edit and delete. My journal tab. Missed days can be logged.
6. **Icon structure.** Mood, navigation and Community artwork are image files in `assets/icons/`. Trez's files drop in with no code changes (`lib/iconRegistry.ts`).
7. **Install from the QR code (PWA).** Manifest, colour three-circle icon in all sizes including maskable and apple-touch, first-open install steps for iPhone (Safari) and Android (Chrome).
8. **Notifications.** Settings screen from the Home bell, off by default, moonii asks first. Log reminder, helped tips (from month 2), 3-day phase heads-up, per pillar (on/off, frequency, time), mute. Web push plus a Supabase reminder service, and a `beta_logging_activity` view showing who is logging. **Not live until the setup in `supabase/functions/send-reminders/README.md` is done.**
9. **Privacy.** Three separate unticked required boxes at sign-up, saved with date, time and version (`beta-2026-12-23`). Signed-in accounts without consent see the boxes first. Privacy Policy and Beta Tester Agreement pages, linked from sign-up only. Welcome page no longer says logs "belong to your account alone".

## Screenshots

![Home check-in and Community](screens/1-home-community.jpg)
![Cycle report and My reports](screens/2-cycle-report.jpg)
![Calendar log, day card and My journal](screens/3-log.jpg)
![Install from the QR code](screens/4-install.jpg)
![Notification settings](screens/5-notifications.jpg)
![Sign-up and privacy](screens/6-privacy.jpg)
![Profile options, not built](screens/7-profile-options.jpg)

## Tests

- `npx tsc --noEmit`: passes.
- Unit tests (`node --test tests/*.test.*`): all pass (51).
- Localization audit: pass.
- Playwright (`npx playwright test`): **25 pass, 1 fails.** The failure, "Home wheel grows on hover and a phase tab previews that phase", **also fails on `main`** (the luteal arc stays thick after the mouse leaves). This branch does not touch it.
- Monthly-report tests were retired because that report was replaced. A new test covers My reports opening a cycle report. Log tests now use the calendar day card.
- Production web build (`npx expo export --platform web`) checked by hand: check-in, report, log, missed day, install steps, notification settings, sign-up boxes and the consent check all work.
- Reminder service: run against a pretend database. It sends the right reminders at the right local times and skips muted or switched-off testers, anyone who has already logged, and repeats.
- Not yet tested on real phones: see the checklist in the build report (section 8).

## Privacy confirmations still open

- Supabase server country (for the policy's `[COUNTRY OF THE SUPABASE SERVER]`).
- Supabase plan, which sets how long backups are kept (`[NUMBER OF DAYS]`).
- Project team is Mandeep and Muhammad only; the secret key is not in Cloudflare.
- Account-deletion script (14 Dec) is on production.
- Policy text: add the phone push services (Google and Apple) to section 4.

Confirmed from the code: no analytics or tracking packages; each tester can only read her own data; account deletion removes her data, login, notification phones and reminder history at once.

## Decisions for Mandeep before merge

1. Fill in the policy brackets: governing-law country and the 30 days.
2. Add the push services to the Privacy Policy (changing the text means a new version, so everyone is asked again).
3. Approve the notification wording and choose the heads-up lines for menstrual, ovulatory and luteal.
4. Profile reminder row: remove it, or turn it into a Notifications row.
5. Check-in title: "is ending" on the last day, "has ended" after.
6. Trez's mood icons: use 8 of the 10, or add lethargic and creative.
7. Policy links: sign-up only, or also in Profile.
8. Translate the new beta wording after approval.
9. Approve the app icon colours.
10. Sign-up reminders step: remove it, or link "Yes" to the new notification settings.

## Muhammad's setup (outside the code)

Server country and plan, team check, secret key location, notification keys, database update, reminder service, deletion script check, Cloudflare test link, Supabase redirect URL for the test link, tester QR code. Exact places to click are in the build report, section 9.
