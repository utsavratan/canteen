
-- Tighten insert policies to require authentication
DROP POLICY IF EXISTS "Authenticated can create order items" ON public.order_items;
DROP POLICY IF EXISTS "Authenticated can create orders" ON public.orders;

CREATE POLICY "Authenticated can create orders" ON public.orders
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Authenticated can create order items" ON public.order_items
  FOR INSERT TO authenticated WITH CHECK (
    EXISTS (SELECT 1 FROM public.orders WHERE orders.id = order_items.order_id AND orders.user_id = auth.uid())
  );
