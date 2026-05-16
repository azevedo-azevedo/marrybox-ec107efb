-- Add frame_url column to events so each event can have a custom photo overlay
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS frame_url text;

-- Storage bucket for event frame PNGs (public read, owner write)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'event-frames',
  'event-frames',
  true,
  10485760,
  ARRAY['image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public can read event frames"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'event-frames');

CREATE POLICY "Owners can upload event frames"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'event-frames'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Owners can update event frames"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'event-frames'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Owners can delete event frames"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'event-frames'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );
