
-- Make order_items insert more restrictive - require valid order_id
DROP POLICY "Anyone can create order items" ON public.order_items;
CREATE POLICY "Authenticated can create order items" ON public.order_items FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "Anon can create order items" ON public.order_items FOR INSERT TO anon WITH CHECK (
  EXISTS (SELECT 1 FROM public.orders WHERE id = order_id)
);

-- Make anon order creation more restrictive
DROP POLICY "Anon can create orders" ON public.orders;
CREATE POLICY "Anon can create orders" ON public.orders FOR INSERT TO anon WITH CHECK (user_id IS NULL);
