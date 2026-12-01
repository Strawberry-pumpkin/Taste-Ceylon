-- Seed data: sample cooks, learners, classes, 8 open cases, 4 refund requests,
-- and 1 staff moderator / admin account.
-- Run after migrations via `supabase db reset` or in Supabase SQL Editor.

do $$
declare
  v_mod_id uuid := '10000000-0000-0000-0000-000000000001';
  v_admin_id uuid := '10000000-0000-0000-0000-000000000002';
  v_cook_rizwan uuid := '20000000-0000-0000-0000-000000000001';
  v_cook_kanthi uuid := '20000000-0000-0000-0000-000000000002';
  v_cook_tharshan uuid := '20000000-0000-0000-0000-000000000003';
  v_cook_nirmala uuid := '20000000-0000-0000-0000-000000000004';
  v_learner_1 uuid := '30000000-0000-0000-0000-000000000001';
  v_learner_2 uuid := '30000000-0000-0000-0000-000000000002';
  v_class_kottu uuid := '40000000-0000-0000-0000-000000000001';
  v_class_kiribath uuid := '40000000-0000-0000-0000-000000000002';
  v_class_hoppers uuid := '40000000-0000-0000-0000-000000000003';
  v_class_pending uuid := '40000000-0000-0000-0000-000000000004';
  v_booking_1 uuid := '50000000-0000-0000-0000-000000000001';
  v_booking_2 uuid := '50000000-0000-0000-0000-000000000002';
  v_booking_3 uuid := '50000000-0000-0000-0000-000000000003';
  v_booking_4 uuid := '50000000-0000-0000-0000-000000000004';
begin
  -- Insert auth users (trigger creates profiles automatically)
  -- Default password for all seed accounts: RasaDemo2026!
  insert into auth.users (
    id, instance_id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at
  )
  values
    (v_mod_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'moderator@rasa.example', crypt('RasaDemo2026!', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}',
     '{"full_name":"Amaya Perera","wants":"learn","lang":"en","city":"Colombo"}', now(), now()),
    (v_admin_id, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'admin@rasa.example', crypt('RasaDemo2026!', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}',
     '{"full_name":"Dilshan Silva","wants":"learn","lang":"en","city":"Colombo"}', now(), now()),
    (v_cook_rizwan, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'rizwan@example.com', crypt('RasaDemo2026!', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}',
     '{"full_name":"Rizwan Hameed","wants":"teach","lang":"en","city":"Colombo"}', now(), now()),
    (v_cook_kanthi, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'kanthi@example.com', crypt('RasaDemo2026!', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}',
     '{"full_name":"Kanthi Wijesekara","wants":"teach","lang":"en","city":"Kandy"}', now(), now()),
    (v_cook_tharshan, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'tharshan@example.com', crypt('RasaDemo2026!', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}',
     '{"full_name":"Tharshan Sivakumar","wants":"teach","lang":"en","city":"Jaffna"}', now(), now()),
    (v_cook_nirmala, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'nirmala@example.com', crypt('RasaDemo2026!', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}',
     '{"full_name":"Nirmala De Silva","wants":"teach","lang":"en","city":"Galle"}', now(), now()),
    (v_learner_1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'maya.k@mail.example', crypt('RasaDemo2026!', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}',
     '{"full_name":"Maya Kumari","wants":"learn","lang":"en","city":"London"}', now(), now()),
    (v_learner_2, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
     'kenji.t@mail.example', crypt('RasaDemo2026!', gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}',
     '{"full_name":"Kenji Takahashi","wants":"learn","lang":"ja","city":"Tokyo"}', now(), now())
  on conflict (id) do nothing;

  -- Staff roles (separate table; never set via sign-up)
  insert into public.user_roles (user_id, role)
  values
    (v_mod_id, 'moderator'),
    (v_admin_id, 'admin')
  on conflict (user_id) do nothing;

  -- Cook profiles (3 approved + 1 pending for New cooks queue)
  update public.cook_profiles
  set bio = 'Street-style kottu and Colombo coastal curries cooked on a cast-iron griddle.',
      region = 'West',
      speciality = 'Kottu & Colombo street food',
      teach_langs = array['si', 'en'],
      id_checked = true, food_safety_checked = true, kitchen_video_checked = true, trial_done = true,
      review_status = 'approved', rating = 4.8
  where user_id = v_cook_rizwan;

  update public.cook_profiles
  set bio = 'Hill-country festival sweets, kiribath, and heirloom spice blends from Kandy.',
      region = 'Central',
      speciality = 'Kiribath & festival sweets',
      teach_langs = array['si', 'en'],
      id_checked = true, food_safety_checked = true, kitchen_video_checked = true, trial_done = true,
      review_status = 'approved', rating = 5.0
  where user_id = v_cook_kanthi;

  update public.cook_profiles
  set bio = 'Crisp Jaffna hoppers, kool, and roasted northern curry powders.',
      region = 'North',
      speciality = 'Hoppers & Jaffna curries',
      teach_langs = array['ta', 'en'],
      id_checked = true, food_safety_checked = true, kitchen_video_checked = true, trial_done = true,
      review_status = 'approved', rating = 4.9
  where user_id = v_cook_tharshan;

  update public.cook_profiles
  set bio = 'Southern sour fish ambul thiyal and clay-pot coastal lunches from Galle.',
      region = 'South',
      speciality = 'Ambul thiyal & southern curries',
      teach_langs = array['si'],
      id_checked = true, food_safety_checked = true, kitchen_video_checked = false, trial_done = false,
      review_status = 'pending', rating = 5.0
  where user_id = v_cook_nirmala;

  -- Classes (3 published + 1 pending)
  insert into public.classes (id, cook_id, title, description, price_cents, spoken_lang, starts_at, duration_minutes, image_url, review_status, is_live)
  values
    (v_class_kottu, v_cook_rizwan, 'Kottu night: street-style chop', 'Chop godamba roti with spiced vegetables and curry gravy.', 2400, 'si', now() + interval '2 days', 75, '/kottu.jpg', 'published', true),
    (v_class_kiribath, v_cook_kanthi, 'Kiribath & festival sweets', 'Diamond-cut milk rice paired with fiery lunu miris.', 3200, 'si', now() + interval '4 days', 120, '/milkRice.jpg', 'published', false),
    (v_class_hoppers, v_cook_tharshan, 'Hoppers from scratch', 'Ferment rice-flour batter and swirl crisp lace-edged hoppers.', 3000, 'ta', now() + interval '5 days', 120, '/hoppers.jpg', 'published', false),
    (v_class_pending, v_cook_nirmala, 'Clay-pot fish ambul thiyal', 'Slow-simmered goraka sour tuna curry in an earthenware pot.', 2800, 'si', now() + interval '7 days', 90, '/fishambul.jpg', 'pending', false)
  on conflict (id) do nothing;

  -- Bookings
  insert into public.bookings (id, learner_id, class_id, guests, amount_cents, status)
  values
    (v_booking_1, v_learner_1, v_class_kottu, 1, 2520, 'paid'),
    (v_booking_2, v_learner_2, v_class_kiribath, 1, 3360, 'paid'),
    (v_booking_3, v_learner_1, v_class_hoppers, 2, 6300, 'paid'),
    (v_booking_4, v_learner_2, v_class_kottu, 1, 2520, 'paid')
  on conflict (id) do nothing;

  -- 8 open reports (cases)
  insert into public.reports (type, priority, source, report_count, reporter_id, subject_user_id, class_id, summary, evidence, suggested_action, status)
  values
    ('chat', 'urgent', 'auto', 3, v_learner_1, v_learner_2, v_class_kottu, 'Repeated abusive messages flagged in live class chat', '{"snippet":"Flagged 3 times in 2 minutes during Kottu night"}', 'suspend', 'open'),
    ('noshow', 'urgent', 'auto', 2, v_learner_1, v_cook_rizwan, v_class_kottu, 'Cook did not join within 15 minutes of scheduled start', '{"scheduled":"18:00","checked_at":"18:16"}', 'refund', 'open'),
    ('payment', 'urgent', 'auto', 4, null, v_learner_2, null, '4 failed payment attempts in 3 minutes (card testing check)', '{"attempts":4,"window":"3m"}', 'suspend', 'open'),
    ('translation', 'soon', 'users', 2, v_learner_2, v_cook_kanthi, v_class_kiribath, 'Japanese caption stream lagged behind spice measurements', '{"lang":"ja","delay_seconds":18}', 'warn', 'open'),
    ('content', 'soon', 'users', 1, v_learner_1, v_cook_nirmala, v_class_pending, 'Class photo appears blurry and missing allergen note for fish', '{"field":"allergens"}', 'remove_content', 'open'),
    ('chat', 'soon', 'users', 1, v_cook_tharshan, v_learner_1, v_class_hoppers, 'Learner posted promotional links in class Q&A', '{"links":2}', 'warn', 'open'),
    ('profile', 'later', 'users', 1, v_learner_2, v_cook_rizwan, null, 'City field spelling mismatch on public cook card', '{"reported_city":"Colombo 03"}', 'dismiss', 'open'),
    ('translation', 'later', 'users', 1, v_learner_1, v_cook_tharshan, v_class_hoppers, 'Minor transliteration typo for curry leaves in caption', '{"term":"karapincha"}', 'dismiss', 'open');

  -- 4 pending refund requests
  insert into public.refund_requests (booking_id, learner_id, amount_cents, reason, meets_policy, status)
  values
    (v_booking_1, v_learner_1, 2520, 'Cook did not join on time', true, 'pending'),
    (v_booking_2, v_learner_2, 3360, 'Cancelled 36 hours before class start', true, 'pending'),
    (v_booking_3, v_learner_1, 6300, 'Schedule conflict 48 hours ahead', true, 'pending'),
    (v_booking_4, v_learner_2, 2520, 'Missed class after it started', false, 'pending');

  -- Initial admin_actions log entries
  insert into public.admin_actions (actor_id, action, target_type, target_id, reason, note)
  values
    (v_mod_id, 'cook_approve', 'cook_profile', v_cook_rizwan::text, 'All four onboarding checks verified', 'Strong kitchen audio'),
    (v_admin_id, 'content_publish', 'class', v_class_kiribath::text, 'Clear recipe steps and allergen list', null);
end $$;
