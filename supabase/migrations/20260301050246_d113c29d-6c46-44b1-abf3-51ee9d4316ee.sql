
-- Fix all RLS policies: Drop RESTRICTIVE policies and recreate as PERMISSIVE

-- ========== canteen_settings ==========
DROP POLICY IF EXISTS "Admin can manage settings" ON public.canteen_settings;
DROP POLICY IF EXISTS "Anyone can read settings" ON public.canteen_settings;

CREATE POLICY "Anyone can read settings" ON public.canteen_settings
  FOR SELECT USING (true);

CREATE POLICY "Admin can manage settings" ON public.canteen_settings
  FOR ALL USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- ========== menu_items ==========
DROP POLICY IF EXISTS "Admin/staff can manage menu" ON public.menu_items;
DROP POLICY IF EXISTS "Anyone can view menu items" ON public.menu_items;

CREATE POLICY "Anyone can view menu items" ON public.menu_items
  FOR SELECT USING (true);

CREATE POLICY "Admin/staff can manage menu" ON public.menu_items
  FOR ALL USING (public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'staff'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'staff'::app_role));

-- ========== order_items ==========
DROP POLICY IF EXISTS "Anon can create order items" ON public.order_items;
DROP POLICY IF EXISTS "Anyone can view order items" ON public.order_items;
DROP POLICY IF EXISTS "Authenticated can create order items" ON public.order_items;

CREATE POLICY "Anyone can view order items" ON public.order_items
  FOR SELECT USING (true);

CREATE POLICY "Authenticated can create order items" ON public.order_items
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Staff/admin can update order items" ON public.order_items
  FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'staff'::app_role));

-- ========== orders ==========
DROP POLICY IF EXISTS "Anon can create orders" ON public.orders;
DROP POLICY IF EXISTS "Anon can view own orders by token" ON public.orders;
DROP POLICY IF EXISTS "Staff/admin can update orders" ON public.orders;
DROP POLICY IF EXISTS "Staff/admin can view all orders" ON public.orders;
DROP POLICY IF EXISTS "Users can create orders" ON public.orders;
DROP POLICY IF EXISTS "Users can view own orders" ON public.orders;

CREATE POLICY "Anyone can view orders" ON public.orders
  FOR SELECT USING (
    auth.uid() = user_id 
    OR public.has_role(auth.uid(), 'admin'::app_role) 
    OR public.has_role(auth.uid(), 'staff'::app_role)
    OR user_id IS NULL
  );

CREATE POLICY "Authenticated can create orders" ON public.orders
  FOR INSERT WITH CHECK (true);

CREATE POLICY "Staff/admin can update orders" ON public.orders
  FOR UPDATE USING (public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'staff'::app_role));

-- ========== profiles ==========
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

CREATE POLICY "Users can view all profiles" ON public.profiles
  FOR SELECT USING (true);

CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = user_id);

-- ========== user_roles ==========
DROP POLICY IF EXISTS "Admins can manage all roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;

CREATE POLICY "Users can view own roles" ON public.user_roles
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all roles" ON public.user_roles
  FOR ALL USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

-- ========== Create missing trigger for handle_new_user ==========
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ========== Storage policies for menu-images ==========
DROP POLICY IF EXISTS "Anyone can view menu images" ON storage.objects;
DROP POLICY IF EXISTS "Staff/admin can upload menu images" ON storage.objects;
DROP POLICY IF EXISTS "Staff/admin can delete menu images" ON storage.objects;

CREATE POLICY "Anyone can view menu images" ON storage.objects
  FOR SELECT USING (bucket_id = 'menu-images');

CREATE POLICY "Staff/admin can upload menu images" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'menu-images' 
    AND (public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'staff'::app_role))
  );

CREATE POLICY "Staff/admin can delete menu images" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'menu-images' 
    AND (public.has_role(auth.uid(), 'admin'::app_role) OR public.has_role(auth.uid(), 'staff'::app_role))
  );
