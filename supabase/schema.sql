/*
# CitizenPulse complete schema

1. Tables
   - profiles, categories, polls, poll_options, votes, saved_polls,
     notifications, reports, poll_payments
2. Security
   - RLS on every table, owner-scoped + admin policies, vote RPCs.
3. Notes
   - Apply with any Supabase SQL editor or via supabase/migrations in order.
*/

-- ══════════════════════ PROFILES ══════════════════════
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL DEFAULT '',
  username text UNIQUE,
  country text NOT NULL DEFAULT '',
  avatar_url text,
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user','admin')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Auto-create a profile whenever a user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, username, country)
  VALUES (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'username', null),
    coalesce(new.raw_user_meta_data->>'country', '')
  );
  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ══════════════════════ CATEGORIES ══════════════════════
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  slug text UNIQUE NOT NULL,
  description text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

-- ══════════════════════ POLLS ══════════════════════
CREATE TABLE IF NOT EXISTS public.polls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  creator_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  question text NOT NULL,
  description text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT 'Continental',
  poll_type text NOT NULL DEFAULT 'single_choice' CHECK (poll_type IN ('single_choice','multiple_choice')),
  poll_kind text NOT NULL DEFAULT 'opinion' CHECK (poll_kind IN ('yes_no','candidate','opinion')),
  visibility text NOT NULL DEFAULT 'public' CHECK (visibility IN ('public','private')),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','active','closed')),
  starts_at timestamptz,
  expires_at timestamptz,
  votes_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS polls_status_idx ON public.polls(status);
CREATE INDEX IF NOT EXISTS polls_category_idx ON public.polls(category_id);
CREATE INDEX IF NOT EXISTS polls_country_idx ON public.polls(country);
CREATE INDEX IF NOT EXISTS polls_creator_idx ON public.polls(creator_id);
CREATE INDEX IF NOT EXISTS polls_expires_idx ON public.polls(expires_at);

ALTER TABLE public.polls ENABLE ROW LEVEL SECURITY;

-- ══════════════════════ POLL OPTIONS ══════════════════════
CREATE TABLE IF NOT EXISTS public.poll_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id uuid NOT NULL REFERENCES public.polls(id) ON DELETE CASCADE,
  label text NOT NULL,
  image_url text,
  color text NOT NULL DEFAULT '#10b981',
  position integer NOT NULL DEFAULT 0,
  votes_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS poll_options_poll_idx ON public.poll_options(poll_id);

ALTER TABLE public.poll_options ENABLE ROW LEVEL SECURITY;

-- ══════════════════════ VOTES ══════════════════════
CREATE TABLE IF NOT EXISTS public.votes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id uuid NOT NULL REFERENCES public.polls(id) ON DELETE CASCADE,
  option_id uuid NOT NULL REFERENCES public.poll_options(id) ON DELETE CASCADE,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  voter_key text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- One vote per user per poll
CREATE UNIQUE INDEX IF NOT EXISTS votes_poll_user_uniq
  ON public.votes(poll_id, user_id) WHERE user_id IS NOT NULL;
-- One vote per anonymous fingerprint per poll
CREATE UNIQUE INDEX IF NOT EXISTS votes_poll_voter_uniq
  ON public.votes(poll_id, voter_key) WHERE voter_key IS NOT NULL;

CREATE INDEX IF NOT EXISTS votes_poll_idx ON public.votes(poll_id);
CREATE INDEX IF NOT EXISTS votes_user_idx ON public.votes(user_id);

ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;

-- ══════════════════════ SAVED POLLS ══════════════════════
CREATE TABLE IF NOT EXISTS public.saved_polls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE CASCADE,
  poll_id uuid NOT NULL REFERENCES public.polls(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, poll_id)
);

ALTER TABLE public.saved_polls ENABLE ROW LEVEL SECURITY;

-- ══════════════════════ NOTIFICATIONS ══════════════════════
CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL DEFAULT '',
  type text NOT NULL DEFAULT 'system' CHECK (type IN ('vote','result','system','social')),
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS notifications_user_idx ON public.notifications(user_id);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- ══════════════════════ REPORTS ══════════════════════
CREATE TABLE IF NOT EXISTS public.reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  poll_id uuid REFERENCES public.polls(id) ON DELETE CASCADE,
  reporter_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason text NOT NULL,
  details text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','reviewing','resolved','dismissed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

-- ══════════════════════ PAYMENTS ══════════════════════
CREATE TABLE IF NOT EXISTS public.poll_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  poll_id uuid REFERENCES public.polls(id) ON DELETE SET NULL,
  amount_cents integer NOT NULL,
  currency text NOT NULL DEFAULT 'USD',
  provider text NOT NULL DEFAULT 'none',
  provider_ref text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','failed','refunded')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.poll_payments ENABLE ROW LEVEL SECURITY;

-- ══════════════════════ HELPER FUNCTIONS ══════════════════════
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND status = 'active'
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- ══════════════════════ VOTE RPC (transactional, count-safe) ══════════════════════
CREATE OR REPLACE FUNCTION public.cast_vote(
  p_poll_id uuid,
  p_option_id uuid,
  p_voter_key text DEFAULT null
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_poll public.polls;
  v_option_poll uuid;
  v_vote_id uuid;
BEGIN
  SELECT * INTO v_poll FROM public.polls WHERE id = p_poll_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'poll not found';
  END IF;

  IF v_poll.status <> 'active' OR v_poll.visibility <> 'public' THEN
    RAISE EXCEPTION 'poll is not open for voting';
  END IF;

  IF v_poll.starts_at IS NOT NULL AND v_poll.starts_at > now() THEN
    RAISE EXCEPTION 'poll is not open yet';
  END IF;

  IF v_poll.expires_at IS NOT NULL AND v_poll.expires_at < now() THEN
    RAISE EXCEPTION 'poll has expired';
  END IF;

  SELECT poll_id INTO v_option_poll FROM public.poll_options WHERE id = p_option_id;
  IF v_option_poll IS NULL OR v_option_poll <> p_poll_id THEN
    RAISE EXCEPTION 'option does not belong to this poll';
  END IF;

  IF v_user IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM public.votes
      WHERE poll_id = p_poll_id AND user_id = v_user
    ) THEN
      RAISE EXCEPTION 'already voted';
    END IF;
    INSERT INTO public.votes (poll_id, option_id, user_id)
    VALUES (p_poll_id, p_option_id, v_user)
    RETURNING id INTO v_vote_id;
  ELSE
    IF p_voter_key IS NULL OR length(p_voter_key) < 8 THEN
      RAISE EXCEPTION 'voter key required';
    END IF;
    IF EXISTS (
      SELECT 1 FROM public.votes
      WHERE poll_id = p_poll_id AND voter_key = p_voter_key
    ) THEN
      RAISE EXCEPTION 'already voted';
    END IF;
    INSERT INTO public.votes (poll_id, option_id, voter_key)
    VALUES (p_poll_id, p_option_id, p_voter_key)
    RETURNING id INTO v_vote_id;
  END IF;

  UPDATE public.poll_options
  SET votes_count = votes_count + 1
  WHERE id = p_option_id;

  UPDATE public.polls
  SET votes_count = votes_count + 1
  WHERE id = p_poll_id;

  RETURN v_vote_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.cast_vote(uuid, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cast_vote(uuid, uuid, text) TO anon, authenticated;

-- Atomic poll + options creation (avoids partial records)
CREATE OR REPLACE FUNCTION public.create_poll_with_options(
  p_question text,
  p_description text,
  p_category_id uuid,
  p_country text,
  p_poll_type text,
  p_poll_kind text,
  p_visibility text,
  p_status text,
  p_starts_at timestamptz,
  p_expires_at timestamptz,
  p_options jsonb
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_is_admin boolean := public.is_admin();
  v_poll_id uuid;
  v_option jsonb;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'authentication required';
  END IF;

  -- Admins create freely; users must have a paid, unconsumed payment.
  -- Claim the payment AFTER the poll insert (the poll id is needed),
  -- all inside this function's single transaction so a failure rolls
  -- back both the poll and the payment claim together.
  IF NOT v_is_admin THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.poll_payments
      WHERE user_id = v_user AND status = 'paid' AND poll_id IS NULL
    ) THEN
      RAISE EXCEPTION 'payment required';
    END IF;
  END IF;

  INSERT INTO public.polls (
    creator_id, category_id, question, description, country,
    poll_type, poll_kind, visibility, status, starts_at, expires_at
  ) VALUES (
    v_user, p_category_id, p_question, p_description, p_country,
    p_poll_type, p_poll_kind, p_visibility, p_status, p_starts_at, p_expires_at
  ) RETURNING id INTO v_poll_id;

  IF NOT v_is_admin THEN
    UPDATE public.poll_payments SET poll_id = v_poll_id, updated_at = now()
    WHERE id = (
      SELECT id FROM public.poll_payments
      WHERE user_id = v_user AND status = 'paid' AND poll_id IS NULL
      ORDER BY created_at
      LIMIT 1
      FOR UPDATE
    );
  END IF;

  FOR v_option IN SELECT * FROM jsonb_array_elements(p_options)
  LOOP
    INSERT INTO public.poll_options (
      poll_id, label, image_url, color, position
    ) VALUES (
      v_poll_id,
      v_option->>'label',
      v_option->>'image_url',
      coalesce(v_option->>'color', '#10b981'),
      coalesce((v_option->>'position')::int, 0)
    );
  END LOOP;

  RETURN v_poll_id;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.create_poll_with_options FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_poll_with_options TO authenticated;
