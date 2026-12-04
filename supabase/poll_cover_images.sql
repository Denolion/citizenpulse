-- CitizenPulse featured poll cover images
-- Run this once in Supabase SQL Editor.
ALTER TABLE public.polls
  ADD COLUMN IF NOT EXISTS cover_image_url text;

-- Reuse the poll-images bucket for both poll covers and answer-option photos.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'poll-images',
  'poll-images',
  true,
  5242880,
  ARRAY['image/jpeg','image/png','image/webp','image/gif']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public visitors can display poll and option images.
DROP POLICY IF EXISTS "Poll images are publicly readable" ON storage.objects;
CREATE POLICY "Poll images are publicly readable"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'poll-images');

-- Only authenticated admins can upload, replace, or delete poll images.
DROP POLICY IF EXISTS "Admins can upload poll images" ON storage.objects;
CREATE POLICY "Admins can upload poll images"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'poll-images' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can update poll images" ON storage.objects;
CREATE POLICY "Admins can update poll images"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'poll-images' AND public.is_admin())
  WITH CHECK (bucket_id = 'poll-images' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can delete poll images" ON storage.objects;
CREATE POLICY "Admins can delete poll images"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'poll-images' AND public.is_admin());
