// moonii beta: Privacy Policy and Beta Tester Agreement.
// Copied word for word from Mandeep's doc "moonii beta: privacy policy and
// tester agreement" (dated 23 December 2026). Text in [BRACKETS] is still to
// be filled in before testers see it. If the wording changes, change
// LEGAL_VERSION too: everyone is then asked to accept the new version.
export const LEGAL_VERSION = "beta-2026-12-28";
export const LEGAL_DATE = "28 December 2026";

export type LegalBlock = { h?: string; p?: string; strong?: string; list?: string[]; ordered?: { title: string; body: string }[] };

export const PRIVACY_POLICY: LegalBlock[] = [
  { p: "This Privacy Policy explains how moonii collects, uses, stores and protects personal information during the beta programme, and the rights available to each participant." },
  { h: "1. Who we are" },
  { p: "moonii is operated by Mandeep Gill, Founder, and Muhammad Osman, Developer (“moonii”, “we”, “us”). We are responsible for the personal information described in this policy. We can be contacted at mandeeeg1@gmail.com." },
  { h: "2. Information we collect" },
  { list: [
    "Account information: name, email address, language and country.",
    "Cycle information: period start dates, cycle length and period length.",
    "Log entries: mood, energy, sleep, movement, nourishment, symptoms and journal notes.",
    "Tip activity: the tips shown to you, those you record as helpful, and your answers to period check-ins.",
    "Reminder information: if you turn on reminders, your device's push address and a record of each reminder sent.",
  ] },
  { p: "Much of this information relates to your health. We collect it only with your explicit consent." },
  { h: "3. How we use your information" },
  { p: "We use your information to:" },
  { list: ["provide the app, including cycle dates, tips and reports", "identify and resolve technical problems", "evaluate and improve moonii."] },
  { p: "We do not use your information for advertising, and we do not sell it." },
  { h: "4. Who can access your information" },
  { strong: "During the beta, Mandeep and Muhammad can access all information you enter, including moods, symptoms, period dates and journal notes, and can identify it as yours.", p: "You may know one of them personally. All log entries, including the journal, are optional." },
  { p: "We do not disclose individual entries to anyone else. Any beta results we share are presented as group results only and do not identify any participant." },
  { p: "The following service providers store or process information so that the app can operate:" },
  { list: ["Supabase, which stores accounts and log entries", "Cloudflare, which hosts the website", "Google, only where you choose “Continue with Google”", "the push service of your phone's browser (Google, Apple or Mozilla), only if you turn on reminders, to deliver them to your device"] },
  { p: "We disclose information to any other party only where required by law." },
  { h: "5. Where your information is stored" },
  { p: "Your information is stored in Japan (Tokyo), which may be outside your country of residence. It may also be accessed from Germany, where Muhammad works. A copy is held on your device and is not removed when you sign out." },
  { h: "6. How long we keep your information" },
  { p: "We retain your information for the duration of the beta. When the beta ends, we will ask whether you wish to keep or delete your account. If we receive no response within 30 days, we will delete it." },
  { p: "When you delete your account, your information is removed from the live app immediately. We do not keep backup copies during the beta." },
  { h: "7. Your rights" },
  { p: "You may at any time:" },
  { list: [
    "access your information, or download a copy, under Profile",
    "correct inaccurate information",
    "delete your account and data under Profile",
    "withdraw your consent by deleting your account or contacting us",
    "object to, or request a restriction on, our use of your information",
    "lodge a complaint with your local data protection authority. In Thailand, this is the Personal Data Protection Committee.",
  ] },
  { p: "If you withdraw your consent, your participation in the beta will end. There is no other consequence." },
  { h: "8. Security" },
  { p: "Log entries can be viewed only after signing in. Access to the database is restricted to Mandeep and Muhammad. If a security incident puts your information at risk, we will notify you and the relevant authorities within the time required by law." },
  { h: "9. Age requirement" },
  { p: "The beta is open only to women aged 18 or over." },
  { h: "10. Changes to this policy" },
  { p: "We will notify you of any change to this policy in the app or by email before it takes effect." },
];

export const TESTER_AGREEMENT: LegalBlock[] = [
  { p: "This Agreement sets out the terms on which you may access and use the beta version of moonii. By accepting it, you agree to the terms below." },
  { ordered: [
    { title: "Beta version.", body: "moonii is a pre-release product. Features may be incomplete, contain errors, or be changed or withdrawn." },
    { title: "Participation.", body: "Participation is voluntary, unpaid and free of charge. You may withdraw at any time without giving a reason." },
    { title: "No medical advice.", body: "moonii does not provide medical advice, diagnosis or treatment. Cycle dates are estimates and must not be relied on for contraception. Consult a doctor about any health concern, and before taking any supplement if you take medication or have a health condition." },
    { title: "Confidentiality.", body: "Until moonii is publicly released, you must not share screenshots, tips, designs or your invitation link, or publicly describe its features, without Mandeep’s permission. This does not restrict you from discussing your own health or experience, or from raising a concern with a doctor or any authority." },
    { title: "Intellectual property.", body: "The moonii name, logo, designs, tips and written content belong to moonii. They may not be copied, distributed or used to create another product." },
    { title: "Your content.", body: "You retain ownership of your log entries and journal notes. We use them only as described in the Privacy Policy." },
    { title: "Feedback.", body: "We may use any feedback you provide to develop moonii, without payment. We will not attribute a quotation to you by name without your consent." },
    { title: "Account security.", body: "You are responsible for keeping your login details confidential and must notify us promptly of any suspected unauthorised use." },
    { title: "Suspension and termination.", body: "We may end the beta or close an account at any time. You will be given the opportunity to download your information first, unless the account has been misused." },
    { title: "Acceptable use.", body: "moonii is provided for personal use only. You must provide accurate account information, use only your own account, and not attempt to access another person’s information or interfere with the operation of the app." },
    { title: "Availability and liability.", body: "The beta is provided “as is”. We do not guarantee that it will be uninterrupted or error-free, or that its dates and tips will be suitable for you. Nothing in this Agreement excludes or limits any liability that cannot be excluded or limited by law." },
    { title: "Changes to this Agreement.", body: "We will notify you before any change takes effect. If you do not accept a change, you may end your participation." },
    { title: "Governing law.", body: "This Agreement is governed by the laws of Thailand. It does not affect any rights you have by law." },
    { title: "Contact.", body: "Questions about this Agreement may be sent to mandeeeg1@gmail.com." },
  ] },
];

// The three sign-up boxes, word for word from the doc.
export const CONSENT_OVER18 = "I confirm that I am 18 or over.";
export const CONSENT_HEALTH = "I consent to moonii collecting and using my health information, including my period dates, symptoms, moods and journal notes. I understand that Mandeep and Muhammad can access it.";
export const CONSENT_POLICY_BEFORE = "I have read the ";
export const CONSENT_POLICY_LINK = "Privacy Policy";
export const CONSENT_POLICY_MIDDLE = " and accept the ";
export const CONSENT_AGREEMENT_LINK = "Beta Tester Agreement";
export const CONSENT_POLICY_AFTER = ".";
