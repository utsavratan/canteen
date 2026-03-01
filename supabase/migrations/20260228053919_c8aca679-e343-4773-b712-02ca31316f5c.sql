
-- Create storage bucket for menu images
INSERT INTO storage.buckets (id, name, public) VALUES ('menu-images', 'menu-images', true)
ON CONFLICT (id) DO NOTHING;

-- Allow anyone to view menu images
CREATE POLICY "Anyone can view menu images"
ON storage.objects FOR SELECT
USING (bucket_id = 'menu-images');

-- Allow admin/staff to upload menu images
CREATE POLICY "Admin/staff can upload menu images"
ON storage.objects FOR INSERT
WITH CHECK (
  bucket_id = 'menu-images'
  AND (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_role(auth.uid(), 'staff'::app_role)
  )
);

-- Allow admin/staff to update menu images
CREATE POLICY "Admin/staff can update menu images"
ON storage.objects FOR UPDATE
USING (
  bucket_id = 'menu-images'
  AND (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_role(auth.uid(), 'staff'::app_role)
  )
);

-- Allow admin/staff to delete menu images
CREATE POLICY "Admin/staff can delete menu images"
ON storage.objects FOR DELETE
USING (
  bucket_id = 'menu-images'
  AND (
    public.has_role(auth.uid(), 'admin'::app_role)
    OR public.has_role(auth.uid(), 'staff'::app_role)
  )
);

-- Add special_requirements column to orders
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS special_requirements text DEFAULT null;

-- Create canteen_settings table if not exists
CREATE TABLE IF NOT EXISTS public.canteen_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  key text UNIQUE NOT NULL,
  value text NOT NULL,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.canteen_settings ENABLE ROW LEVEL SECURITY;

-- Anyone can read settings
CREATE POLICY "Anyone can read settings"
ON public.canteen_settings FOR SELECT
USING (true);

-- Admin can manage settings
CREATE POLICY "Admin can manage settings"
ON public.canteen_settings FOR ALL
USING (public.has_role(auth.uid(), 'admin'::app_role));
