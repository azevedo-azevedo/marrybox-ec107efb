
-- USERS (profiles)
CREATE TABLE public.users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  couple_name TEXT,
  google_access_token TEXT,
  google_refresh_token TEXT,
  google_email TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON public.users
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.users
  FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.users
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.users (id, email, couple_name)
  VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'couple_name');
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- EVENTS
CREATE TABLE public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  event_date DATE,
  location TEXT,
  slug TEXT NOT NULL UNIQUE,
  drive_folder_id TEXT,
  drive_photos_folder_id TEXT,
  drive_videos_folder_id TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  allow_videos BOOLEAN NOT NULL DEFAULT true,
  allow_messages BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_events_slug ON public.events(slug);
CREATE INDEX idx_events_user_id ON public.events(user_id);

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner full access on events" ON public.events
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Public can view active events" ON public.events
  FOR SELECT USING (is_active = true);

-- UPLOADS
CREATE TABLE public.uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  drive_file_id TEXT,
  drive_thumbnail_url TEXT,
  file_type TEXT NOT NULL CHECK (file_type IN ('photo','video')),
  file_size BIGINT,
  uploader_name TEXT,
  message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_uploads_event_id ON public.uploads(event_id);

ALTER TABLE public.uploads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owner full access on uploads" ON public.uploads
  FOR ALL
  USING (EXISTS (SELECT 1 FROM public.events e WHERE e.id = uploads.event_id AND e.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.events e WHERE e.id = uploads.event_id AND e.user_id = auth.uid()));

CREATE POLICY "Anyone can insert into active events" ON public.uploads
  FOR INSERT
  WITH CHECK (EXISTS (SELECT 1 FROM public.events e WHERE e.id = uploads.event_id AND e.is_active = true));

CREATE POLICY "Public can view uploads of active events" ON public.uploads
  FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.events e WHERE e.id = uploads.event_id AND e.is_active = true));
