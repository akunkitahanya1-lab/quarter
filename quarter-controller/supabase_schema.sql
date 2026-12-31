-- QUARTER CONTROLLER — Supabase Schema & Storage Policies (Updated)
-- Security: RLS enabled on all tables. Never put the service_role key in frontend code.

-- 1. Storage Bucket for Controller Backgrounds
INSERT INTO storage.buckets (id, name, public)
VALUES ('quarter-controller-backgrounds', 'quarter-controller-backgrounds', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "qc_bg_read_public"
ON storage.objects FOR SELECT
USING (bucket_id = 'quarter-controller-backgrounds');

CREATE POLICY "qc_bg_insert_own"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'quarter-controller-backgrounds'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "qc_bg_update_own"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'quarter-controller-backgrounds'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY "qc_bg_delete_own"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'quarter-controller-backgrounds'
  AND (storage.foldername(name))[1] = auth.uid()::text
);

-- 2. User Backgrounds Metadata & Non-Destructive Transform Table
CREATE TABLE IF NOT EXISTS public.quarter_controller_backgrounds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  background_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  image_url TEXT NOT NULL,
  transform_json JSONB NOT NULL DEFAULT '{"fit":"cover","scale":1,"posX":0,"posY":0,"rotation":0,"brightness":100,"contrast":100,"saturation":100,"blur":0,"overlayOpacity":35}'::jsonb,
  uploaded_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  is_active BOOLEAN NOT NULL DEFAULT false
);

ALTER TABLE public.quarter_controller_backgrounds ENABLE ROW LEVEL SECURITY;

CREATE POLICY "qc_bg_table_select_own"
ON public.quarter_controller_backgrounds FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "qc_bg_table_insert_own"
ON public.quarter_controller_backgrounds FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "qc_bg_table_update_own"
ON public.quarter_controller_backgrounds FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "qc_bg_table_delete_own"
ON public.quarter_controller_backgrounds FOR DELETE
TO authenticated
USING (auth.uid() = user_id);

-- 3. User Controller Configuration Table
CREATE TABLE IF NOT EXISTS public.quarter_controller_configs (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  preset_id TEXT NOT NULL DEFAULT 'CLASSIC',
  settings_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  layout_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  appearance_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  gamepad_mapping_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.quarter_controller_configs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "qc_cfg_select_own"
ON public.quarter_controller_configs FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "qc_cfg_upsert_own"
ON public.quarter_controller_configs FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "qc_cfg_update_own"
ON public.quarter_controller_configs FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- 4. Optional Device-Based Controller Profile Table (No Login Required)
-- Useful when players want their custom controller layout/settings synced across reloads on a device ID.
CREATE TABLE IF NOT EXISTS public.quarter_controller_device_profiles (
  device_id TEXT PRIMARY KEY,
  preset_id TEXT NOT NULL DEFAULT 'CLASSIC',
  settings_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  layout_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  appearance_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  gamepad_mapping_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.quarter_controller_device_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "qc_device_select"
ON public.quarter_controller_device_profiles FOR SELECT
USING (true);

CREATE POLICY "qc_device_insert"
ON public.quarter_controller_device_profiles FOR INSERT
WITH CHECK (length(device_id) >= 8);

CREATE POLICY "qc_device_update"
ON public.quarter_controller_device_profiles FOR UPDATE
USING (length(device_id) >= 8)
WITH CHECK (length(device_id) >= 8);
