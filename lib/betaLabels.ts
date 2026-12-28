// Beta v1 strings (January 2027). English only for the beta; every other
// language falls back to English until these are translated.
const en = {
  // End-of-phase check-in
  checkinEnding: "Your {phase} phase is ending. Which of these tips helped, if any?",
  checkinEnded: "Your {phase} phase has ended. Which of these tips helped, if any?",
  helped: "Helped",
  save: "Save",
  noneThisTime: "None this time",
  checkinThanks: "Thank you. moonii will remember what helped.",
  // Cycle report
  reportCycleLabel: "Your cycle",
  reportCoverTitle: "Your {month}, in your own rhythm",
  reportCoverBody: "{days} days, four phases, and the tips that helped you most.",
  reportRanFor: "Your cycle ran for",
  reportLonger: "{days} longer than your last cycle. Cycles stretch and shorten, and moonii moves with yours.",
  reportShorter: "{days} shorter than your last cycle. Cycles stretch and shorten, and moonii moves with yours.",
  daysWord: "days",
  dayWord: "day",
  reportHowYouFelt: "How you felt",
  reportHowYouFeltBody: "Bigger words are the moods you logged most. Each colour is the phase you felt it in most.",
  reportNoMoods: "No moods were logged this cycle.",
  reportBody: "What your body was saying",
  reportBodyBody: "One row per symptom, with a dot on every day you logged it.",
  reportNoSymptoms: "No symptoms were logged this cycle.",
  reportWorked: "What worked for you",
  reportWorkedBody: "The tips you marked as Helped this cycle.",
  reportNothingStoodOut: "Nothing stood out this cycle, and that is worth knowing too. moonii will bring you different ideas next time.",
  reportInPhase: "{pillar}, in your {phase} phase",
  reportLoggedFrom: "Made from the {days} days you logged",
  myReports: "My reports",
  myReportsEmpty: "Your first report arrives when your next period starts.",
  openReport: "Open report",
  backToReports: "Back to Cycle",
  // Community
  articlesComingSoon: "Articles coming soon",
  // Log calendar and journal
  logCalendar: "Calendar",
  myJournal: "My journal",
  estimatedKey: "Dashed days are estimated",
  todayKey: "Today",
  noEntryForDay: "Nothing logged for this day.",
  addForDay: "Add a log for this day",
  journalSub: "How you’ve been feeling, day by day.",
  journalEmpty: "Your journal entries will appear here, day by day.",
  cycleDayShort: "Day {day}",
  journalNote: "Journal note",
  energyTag: "Energy: {value}",
  sleepTag: "Sleep: {value}",
  editEntry: "Edit",
  deleteEntry: "Delete",
  futureDay: "This day is still to come.",
  close: "Close",
  // Install as an app
  installTitle: "Get moonii on your phone",
  installBody: "moonii is made to live on your home screen, like any other app. It takes less than a minute.",
  installIosStep1: "Tap the Share button at the bottom of Safari (the square with an arrow pointing up). On newer iPhones, tap ••• first, then Share.",
  installIosStep2: "Scroll down and tap Add to Home Screen.",
  installIosStep3: "Check the name says moonii, then tap Add.",
  installIosNotSafari: "On iPhone this only works in Safari. Copy this page’s link, open Safari, paste it, then follow these steps.",
  installAndroidButton: "Install moonii",
  installAndroidStep1: "Tap the menu ⋮ at the top right of Chrome.",
  installAndroidStep2: "Tap Install app (on some phones it says Add to Home screen).",
  installAndroidStep3: "Tap Install.",
  installAfter: "Then open moonii from the new icon on your home screen and sign in.",
  notNow: "Not now",
} as const;

export type BetaLabel = keyof typeof en;

const dictionaries: Record<string, Partial<Record<BetaLabel, string>>> = { en };

export function beta(language: string | undefined, key: BetaLabel, vars?: Record<string, string | number>): string {
  let value = dictionaries[language ?? "en"]?.[key] ?? en[key];
  if (vars) for (const [name, replacement] of Object.entries(vars)) value = value.split(`{${name}}`).join(String(replacement));
  return value;
}
