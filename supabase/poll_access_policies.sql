-- CitizenPulse poll visibility and admin management policies
-- Run this once in Supabase SQL Editor after the main schema is installed.
-- This keeps RLS enabled; it does not expose draft/private polls publicly.

-- Categories are public reference data used by poll creation and display.
DROP POLICY IF EXISTS "Categories are viewable by everyone" ON public.categories;
CREATE POLICY "Categories are viewable by everyone"
ON public.categories FOR SELECT TO anon, authenticated
USING (true);
GRANT SELECT ON public.categories TO anon, authenticated;

-- Public visitors can read only published public polls.
DROP POLICY IF EXISTS "Public can view published polls" ON public.polls;
CREATE POLICY "Public can view published polls"
ON public.polls FOR SELECT TO anon, authenticated
USING (visibility = 'public' AND status IN ('active', 'closed'));

-- Active admins can read every poll, including drafts and private polls.
DROP POLICY IF EXISTS "Admins can view all polls" ON public.polls;
CREATE POLICY "Admins can view all polls"
ON public.polls FOR SELECT TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can update polls" ON public.polls;
CREATE POLICY "Admins can update polls"
ON public.polls FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete polls" ON public.polls;
CREATE POLICY "Admins can delete polls"
ON public.polls FOR DELETE TO authenticated
USING (public.is_admin());

GRANT SELECT, UPDATE, DELETE ON public.polls TO authenticated;
GRANT SELECT ON public.polls TO anon;

-- Poll options follow the visibility of their parent poll.
DROP POLICY IF EXISTS "Options visible for published polls" ON public.poll_options;
CREATE POLICY "Options visible for published polls"
ON public.poll_options FOR SELECT TO anon, authenticated
USING (
  EXISTS (
    SELECT 1
    FROM public.polls p
    WHERE p.id = poll_options.poll_id
      AND p.visibility = 'public'
      AND p.status IN ('active', 'closed')
  )
);

DROP POLICY IF EXISTS "Admins can view all poll options" ON public.poll_options;
CREATE POLICY "Admins can view all poll options"
ON public.poll_options FOR SELECT TO authenticated
USING (public.is_admin());

DROP POLICY IF EXISTS "Admins can update poll options" ON public.poll_options;
CREATE POLICY "Admins can update poll options"
ON public.poll_options FOR UPDATE TO authenticated
USING (public.is_admin())
WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete poll options" ON public.poll_options;
CREATE POLICY "Admins can delete poll options"
ON public.poll_options FOR DELETE TO authenticated
USING (public.is_admin());

GRANT SELECT, UPDATE, DELETE ON public.poll_options TO authenticated;
GRANT SELECT ON public.poll_options TO anon;

-- Permit admins to read profile rows for admin-only relational queries,
-- without exposing profiles to anonymous/public users.
DROP POLICY IF EXISTS "Admins can view profiles" ON public.profiles;
CREATE POLICY "Admins can view profiles"
ON public.profiles FOR SELECT TO authenticated
USING (public.is_admin());
GRANT SELECT ON public.profiles TO authenticated;
