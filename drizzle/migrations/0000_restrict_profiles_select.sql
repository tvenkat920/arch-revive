DROP POLICY IF EXISTS "Profiles selectable by authenticated" ON public.profiles;
CREATE POLICY "Users view own profile" ON public.profiles FOR SELECT TO authenticated USING ((select auth.uid()) = id);