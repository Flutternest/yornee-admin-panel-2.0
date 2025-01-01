
-- Allow public INSERT on event_photos
CREATE POLICY "Anyone can insert event photos" ON public.event_photos FOR INSERT TO public WITH CHECK (true);
-- Allow public UPDATE on event_photos
CREATE POLICY "Anyone can update event photos" ON public.event_photos FOR UPDATE TO public USING (true) WITH CHECK (true);
-- Allow public DELETE on event_photos
CREATE POLICY "Anyone can delete event photos" ON public.event_photos FOR DELETE TO public USING (true);

-- Allow public INSERT on products
CREATE POLICY "Anyone can insert products" ON public.products FOR INSERT TO public WITH CHECK (true);
-- Allow public UPDATE on products
CREATE POLICY "Anyone can update products" ON public.products FOR UPDATE TO public USING (true) WITH CHECK (true);
-- Allow public DELETE on products
CREATE POLICY "Anyone can delete products" ON public.products FOR DELETE TO public USING (true);

-- Allow public INSERT on race_categories
CREATE POLICY "Anyone can insert race categories" ON public.race_categories FOR INSERT TO public WITH CHECK (true);
-- Allow public UPDATE on race_categories
CREATE POLICY "Anyone can update race categories" ON public.race_categories FOR UPDATE TO public USING (true) WITH CHECK (true);
-- Allow public DELETE on race_categories
CREATE POLICY "Anyone can delete race categories" ON public.race_categories FOR DELETE TO public USING (true);

-- Allow public UPDATE on registrations
CREATE POLICY "Anyone can update registrations" ON public.registrations FOR UPDATE TO public USING (true) WITH CHECK (true);
-- Allow public DELETE on registrations
CREATE POLICY "Anyone can delete registrations" ON public.registrations FOR DELETE TO public USING (true);

-- Allow public UPDATE on registration_participants
CREATE POLICY "Anyone can update participants" ON public.registration_participants FOR UPDATE TO public USING (true) WITH CHECK (true);
-- Allow public DELETE on registration_participants
CREATE POLICY "Anyone can delete participants" ON public.registration_participants FOR DELETE TO public USING (true);

-- Add price/fee column to race_categories if not exists
ALTER TABLE public.race_categories ADD COLUMN IF NOT EXISTS registration_fee numeric DEFAULT 0;
