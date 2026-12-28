# moonii reminder service — setup (Muhammad)

Nothing here is live until these steps are done. Each needs Mandeep's go-ahead for production.

1. **Make the keys (once):** `npx web-push generate-vapid-keys`
   - Public key → Cloudflare Pages env var `EXPO_PUBLIC_VAPID_PUBLIC_KEY` (then rebuild).
   - Both keys → Supabase secrets `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`.
   - `VAPID_SUBJECT` → `mailto:` + the moonii contact email.
   - `CRON_SECRET` → any long random string.
2. **Database:** run `supabase/migrations/20261228_beta_notifications.sql`.
3. **Deploy:** `supabase functions deploy send-reminders --no-verify-jwt`
4. **Every 15 minutes:** in the SQL editor (needs the `pg_cron` and `pg_net` extensions on):

   ```sql
   select cron.schedule('moonii-reminders', '*/15 * * * *', $$
     select net.http_post(
       url := 'https://<project-ref>.supabase.co/functions/v1/send-reminders',
       headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>')
     );
   $$);
   ```
5. **Who is logging:** `select * from public.beta_logging_activity order by last_log_date desc nulls last;`

If tips change, run `node scripts/build-reminder-tips.mjs` and redeploy.

Fixed times (change in `index.ts`): helped-tip reminder 09:00 on the first day of the phase; phase heads-up 18:00; weekly pillar ideas on Mondays. All in the tester's own time zone.
