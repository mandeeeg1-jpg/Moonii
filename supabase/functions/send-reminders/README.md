# moonii reminder service — setup

No keys or secrets to copy. The service creates its own notification keys on
its first run and keeps them in `public.push_config`, which only the service can
read. The app reads the public half through `get_push_public_key()`.

1. **Database:** run `supabase/migrations/20261228_beta_notifications.sql`.
2. **Deploy:** `supabase functions deploy send-reminders --no-verify-jwt`
   (the function checks the tester's own sign-in for test reminders; the
   schedule needs none, and calling it extra times sends nothing twice).
3. **Run once** to create the keys: call the function URL once (any request).
4. **Every 15 minutes** (SQL editor; needs the `pg_cron` and `pg_net` extensions):

   ```sql
   select cron.schedule('moonii-reminders', '*/15 * * * *', $$
     select net.http_post(url := 'https://<project-ref>.supabase.co/functions/v1/send-reminders');
   $$);
   ```
5. **Test:** in the app, Notification settings → switch on → "Send me a test reminder".
6. **Who is logging:** `select * from public.beta_logging_activity order by last_log_date desc nulls last;`

If tips change, run `node scripts/build-reminder-tips.mjs` and redeploy.

Fixed times (change in `index.ts`): helped-tip reminder 09:00 on the first day of the phase; phase heads-up 18:00; weekly pillar ideas on Mondays. All in the tester's own time zone.
