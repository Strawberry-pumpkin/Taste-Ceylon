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
11. `supabase/seed.sql` (optional sample cooks, classes, cases, refunds, and staff)

If using the **Supabase CLI**:
```bash
supabase init
supabase link --project-ref <your-ref>
supabase db reset
```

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
