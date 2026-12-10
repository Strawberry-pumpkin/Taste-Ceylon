# Supabase Setup for Rasa

## 1. Run the SQL migrations (in order)

If using the **Supabase Dashboard -> SQL Editor**, copy and run each file in `supabase/migrations/` in numeric order, followed by `supabase/seed.sql`:

1. `supabase/migrations/20261201000001_profiles_and_roles.sql`
2. `supabase/migrations/20261201000002_classes_bookings_saved.sql`
3. `supabase/migrations/20261201000003_reports_refunds_actions.sql`
4. `supabase/migrations/20261201000004_rls_hooks_and_functions.sql`
5. `supabase/migrations/20261201000005_storage.sql`
6. `supabase/migrations/20261201000006_scans.sql` (Scanned dishes: `scans` table, private `scan-photos` bucket, 30-day cleanup job)
7. `supabase/migrations/20261201000007_guest_scan_quota.sql` (guest scans; no longer used, removed again by migration 9)
8. `supabase/migrations/20261201000008_plans.sql` (Free and Plus plans: `profiles.plan`, monthly scan allowance, booking discount columns)
9. `supabase/migrations/20261201000009_drop_guest_scans.sql` (scanning needs an account: drops the guest scan table, functions and cleanup job)
10. `supabase/migrations/20261201000010_scan_limits.sql` (monthly scan allowance: Free 10, Plus 50)
11. `supabase/migrations/20261202000001_set_class_live.sql` (cooks mark their own published class live)
12. `supabase/migrations/20261204000001_remove_staff_aal2_requirement.sql` (staff no longer need 2-step verification)
13. `supabase/migrations/20261209000001_rename_plus_to_pro.sql` (renames the paid plan Plus to Pro; same price and limits)
14. `supabase/migrations/20261209000002_billing.sql` (Pro billing: subscription columns on `profiles`, `billing_events` log, `apply_billing_event()` for the Dodo webhook)
15. `supabase/migrations/20261210000001_class_purchases.sql` (buying a single class: Dodo product columns on `classes`, `bookings.payment_id`, `apply_class_payment()` and `apply_class_refund()` for the webhook; cooks can now write only the class-form columns)
16. `supabase/seed.sql` (optional sample cooks, classes, cases, refunds, and staff)

If using the **Supabase CLI**:
```bash
supabase init
supabase link --project-ref <your-ref>
supabase db reset
```

### Payments webhook (Edge Function)

Dodo Payments tells Rasa about Pro subscriptions and single class purchases through
`supabase/functions/dodo-webhook`. It needs migration 14 (`apply_billing_event()`) and migration 15
(`apply_class_payment()`, `apply_class_refund()`). Redeploy it after pulling this change.

Buying a class: the Next.js app (not the function) creates one Dodo product per class the first
time it is bought, using `DODO_PAYMENTS_API_KEY` and the service-role key
(`SUPABASE_SERVICE_ROLE_KEY` in `.env.local` / the host's settings). Only the webhook adds the booking.

1. **Deploy it with JWT verification off** (Dodo signs its own requests and sends no Supabase token):
   - CLI: `supabase functions deploy dodo-webhook --no-verify-jwt`
   - or Dashboard -> **Edge Functions -> Deploy a new function -> Via editor**, name it `dodo-webhook`,
     paste `index.ts`, deploy, then turn off **Verify JWT** in the function's settings.
2. **Add secrets** (Dashboard -> **Edge Functions -> Secrets**): `DODO_PAYMENTS_API_KEY`,
   `DODO_PRO_PRODUCT_ID`, `DODO_PAYMENTS_ENVIRONMENT` (`test_mode` or `live_mode`) and, after step 3,
   `DODO_PAYMENTS_WEBHOOK_KEY`. `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided automatically.
3. **In Dodo** -> Developer -> Webhooks -> Add endpoint:
   `https://<project-ref>.supabase.co/functions/v1/dodo-webhook`, `subscription.*`, `payment.succeeded`
   and `refund.succeeded` events (the last two are for class purchases). Copy the
   endpoint's signing secret (`whsec_…`) into the `DODO_PAYMENTS_WEBHOOK_KEY` secret.
4. Check: the endpoint's **Testing -> Send example** should show up in the function's **Logs**
   (as "subscription not found, skipped", since the example is made up). A real test checkout's
   result is in the `billing_events` table (`outcome` column).

## 2. Enable Auth settings in the Supabase Dashboard

- **Authentication -> Hooks -> Customize Access Token (JWT) Claims**: select `public.custom_access_token_hook`.
- **Authentication -> Providers -> Email**: enable "Confirm email". Update the "Confirm signup" email template to include `{{ .Token }}` so learners/cooks can enter the 6-digit verification code on `/verify`.
- **Authentication -> Providers -> Google / Apple**: add client IDs and set redirect URL to `<origin>/auth/callback`.
- **Authentication -> URL Configuration**: add `http://localhost:3000/**` and your deployed URL to Redirect URLs.
- **Authentication -> MFA**: ensure TOTP is enabled (used by `/staff/login` for `aal2`).

## 3. Add a staff admin user by hand

Staff accounts can **never** be created via `/signup`. To grant an existing `@rasa.example` user admin access, run in SQL Editor:

```sql
insert into public.user_roles (user_id, role)
values ('<auth-user-uuid>', 'admin')
on conflict (user_id) do update set role = excluded.role;
```
