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


-- Admins may add new answer options while editing an existing poll.
DROP POLICY IF EXISTS "Admins can insert poll options" ON public.poll_options;
CREATE POLICY "Admins can insert poll options"
ON public.poll_options FOR INSERT TO authenticated
WITH CHECK (public.is_admin());
GRANT INSERT ON public.poll_options TO authenticated;

-- Public image bucket for optional candidate / answer-option photos.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'poll-images',
  'poll-images',
  true,
  5242880,
  ARRAY['image/jpeg','image/png','image/webp','image/gif']
)
ON CONFLICT (id) DO UPDATE
SET public = true,
    file_size_limit = 5242880,
    allowed_mime_types = ARRAY['image/jpeg','image/png','image/webp','image/gif'];

DROP POLICY IF EXISTS "Anyone can view poll option photos" ON storage.objects;
CREATE POLICY "Anyone can view poll option photos"
ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id = 'poll-images');

DROP POLICY IF EXISTS "Admins can upload poll option photos" ON storage.objects;
CREATE POLICY "Admins can upload poll option photos"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'poll-images' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can update poll option photos" ON storage.objects;
CREATE POLICY "Admins can update poll option photos"
ON storage.objects FOR UPDATE TO authenticated
USING (bucket_id = 'poll-images' AND public.is_admin())
WITH CHECK (bucket_id = 'poll-images' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can delete poll option photos" ON storage.objects;
CREATE POLICY "Admins can delete poll option photos"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'poll-images' AND public.is_admin());
