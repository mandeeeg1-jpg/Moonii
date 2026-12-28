// Copies the English tip nudges the reminder service needs (id, pillar,
// phase, nudge) into supabase/functions/send-reminders/tips.json.
// Run again whenever data/tipLibrary.ts changes:  node scripts/build-reminder-tips.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { transform } = require("sucrase");
const src = readFileSync(new URL("../data/tipLibrary.ts", import.meta.url), "utf8");
const { code } = transform(src, { transforms: ["typescript", "imports"] });
const mod = { exports: {} };
new Function("module", "exports", "require", code)(mod, mod.exports, () => ({}));
const tips = mod.exports.TIP_LIBRARY.map(({ id, pillar, phase, nudge }) => ({ id, pillar, phase, nudge }));
writeFileSync(new URL("../supabase/functions/send-reminders/tips.json", import.meta.url), JSON.stringify(tips, null, 1) + "\n");
console.log(`wrote ${tips.length} tips`);
